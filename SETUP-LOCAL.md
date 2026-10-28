# Dyad 本机部署记录（SETUP-LOCAL.md）

> 本机专属部署笔记，记录让 `dyad-sh/dyad` 在这台 Windows 机器上跑起来所做的全部改动。
> 不是上游文档；重新 clone 后需要重做这些步骤。

## 1. 位置与结论

| 项 | 值 |
|---|---|
| 仓库目录 | `E:\projects\deepseek\Dyad` |
| 上游 | https://github.com/dyad-sh/dyad（MIT） |
| 本地 commit | `6465108`（2026-10-27，"Fix scrollbar flicker during guided deployment"） |
| 版本 | `1.21.0-beta.2` |
| 形态 | Electron 桌面应用（Electron 40 / Chromium 144 / Node 24，ABI 143） |
| 状态 | ✅ 已能启动，窗口正常渲染（Settings 页已验证，标题 `Dyad`） |

启动：

```powershell
cd E:\projects\deepseek\Dyad
powershell -ExecutionPolicy Bypass -File .\start-dyad.ps1
```

关闭：**直接关窗口**，脚本会顺带停掉 vite dev server。

## 2. 依赖安装（和上游 `npm install` 的差异）

上游依赖本身是好的（不像之前的 Open-Laudable 有个 404 包），只是本机有两个约束：
**沙箱禁止管道子进程**、**GitHub Releases 不可达**。所以：

```powershell
$env:npm_config_cache = "E:\projects\deepseek\Dyad\.npm-cache"
$env:ELECTRON_CACHE   = "E:\projects\deepseek\Dyad\.electron-cache"
npm install --no-audit --no-fund --ignore-scripts
```

`--ignore-scripts` 之后手工补四个二进制（全部走 npmmirror）：

| 组件 | 来源 |
|---|---|
| `electron@40.0.0` 二进制 | `https://npmmirror.com/mirrors/electron/40.0.0/electron-v40.0.0-win32-x64.zip` → 解压到 `node_modules/electron/dist`，写 `path.txt` = `electron.exe` |
| `better-sqlite3` | `https://registry.npmmirror.com/-/binary/better-sqlite3/v12.6.2/better-sqlite3-v12.6.2-electron-v143-win32-x64.tar.gz` → 解出 `build/Release/better_sqlite3.node`；同一 tarball 另存 `prebuilds/` 供 forge 复用 |
| `dugite` 内置 git | `https://registry.npmmirror.com/-/binary/git-for-windows/v2.47.1.windows.1/MinGit-2.47.1-64-bit.zip` → 解压到 `node_modules/dugite/git`（确认有 `cmd/git.exe`） |
| `@vscode/ripgrep` 二进制 | npmmirror 没有镜像，改从本机 DSH 自带的同一版本拷贝：`D:\softwares\deepseek\resources\app.asar.unpacked\dsh\node_modules\@vscode\ripgrep-win32-x64\bin\rg.exe` → `node_modules/@vscode/ripgrep/bin/rg.exe`（`ripgrep 15.0.0`，正好是包期望的版本） |

`node-pty@1.1.0` 自带 `prebuilds/win32-x64/*.node`（Node-API，跨 ABI 稳定），无需编译。
esbuild 的 `@esbuild/win32-x64` 平台包随依赖装好，无需额外处理。

## 3. 启动时必须处理的四件事

| # | 问题 | 现象 | 对策 |
|---|---|---|---|
| 1 | DSH 注入 `ELECTRON_RUN_AS_NODE=1` | Electron 退化成纯 Node：`ipcMain` 为 undefined、窗口永不出现 | 启动前 `Remove-Item Env:ELECTRON_RUN_AS_NODE` |
| 2 | Chromium 沙箱在本机启动即崩 | 不加 `--no-sandbox` 时进程 `STATUS_BREAKPOINT (0x80000003)`，无任何输出 | 加 `--no-sandbox` |
| 3 | dev 模式 userData 默认落在仓库 `./userData` | vite 监听 Chromium 的 `Network/Cookies-journal` 等文件，`EBUSY ... watch` 直接把 vite 进程打崩 | 设 `DYAD_DEV_USER_DATA_DIR=E:\projects\deepseek\.dyad-profile`（`main.ts` 在 `NODE_ENV=development` 时用它 `app.setPath("userData")`） |
| 4 | `os.tmpdir()` / 打包缓存不可写 | `EPERM` 建临时目录 | `TEMP`/`TMP` 指到 `.tmp-temp` |

## 4. 为什么不直接用 `npm start`

`npm start` = `node scripts/start-supervisor.mjs` → `electron-forge start`。本机上
forge 会打印 `√ Launched Electron app` 然后 Electron 立刻退出，且不给任何原因
（换 `--no-sandbox`、清 `ELECTRON_RUN_AS_NODE` 后仍然如此）。

因此：

- **首次**要在一个非沙箱窗口跑一次 `npm start`，只为让它完成 `.vite` 构建；
- **日常**用 `start-dyad.ps1`：vite 起渲染进程 dev server（5173）+ 直接跑
  `.vite/build/main_bootstrap.js`，等价但可控。

另外 forge 的「Preparing native dependencies」会尝试重建 `better-sqlite3` / `node-pty`；
二进制已经就位，所以可以 `DYAD_SKIP_NATIVE_REBUILD=true` 直接跳过（forge.config.ts 支持这个开关）。

## 5. 数据与产物落点

| 路径 | 内容 |
|---|---|
| `E:\projects\deepseek\.dyad-profile\` | dev 模式的 userData：`sqlite.db`、`logs/main.log`、Chromium profile、managed-tools |
| `C:\Users\cui\dyad-apps\` | 生成的应用默认目录（`os.homedir()` 下） |
| `.npm-cache/`、`.electron-cache/` | 依赖 / Electron 下载缓存（约 0.5 GB） |
| `.tmp-logs/` | `vite.log`、`vite.err.log`、`electron.log`、`electron.err.log`、`electron.pid` |

## 6. 已知缺口

- `git config --global` 写不了（`C:\Users\cui\.gitconfig` 有 ACL 问题），启动日志里
  的 `Failed to add safe directory ... could not lock config file` 可忽略——
  该文件里已有 `safe.directory = *`，git 功能正常。
- 没有配置任何模型 API Key：启动后停在 Settings，需要填 Key 或用本机 Ollama。

## 7. 本机改动清单

```
 M .gitignore          # 忽略本机缓存目录
?? start-dyad.ps1      # 本机启动脚本
```

## 8. 验证记录（2026-10-28）

- vite dev server：`http://127.0.0.1:5173/` 200
- Electron：PID 存活，窗口标题 `Dyad`，`--remote-debugging-port=9222` 可连
- 渲染进程（经 CDP 取 DOM）：`document.title = "Dyad"`，`#root` 有子节点，
  `body.innerText` ≈ 7500 字符，Settings 页签齐全
  （General / Workflow / AI Model / Providers / Telemetry / Integrations /
  Build and Agent Permissions / Advanced / Experiments / Danger Zone）
- `better-sqlite3`：Electron ABI 143 预编译加载正常（应用已建库并跑通 IPC）
- `dugite`：`node_modules\dugite\git\cmd\git.exe --version` → `git version 2.47.1.windows.1`
- `ripgrep`：`node_modules\@vscode\ripgrep\bin\rg.exe --version` → `ripgrep 15.0.0`
