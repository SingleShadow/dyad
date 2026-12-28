# Dyad 本机部署记录（SETUP-LOCAL.md）

> 本机专属部署笔记，记录让 `dyad-sh/dyad` 在这台 Windows 机器上跑起来所做的全部改动。
> 不是上游文档；重新 clone 后需要重做这些步骤。

## 1. 位置与结论

| 项 | 值 |
|---|---|
| 仓库目录 | `E:\projects\deepseek\Dyad` |
| 上游 | https://github.com/dyad-sh/dyad（MIT） |
| 本地 commit | `8db69cde`（2026-12-29，"Merge branch 'main' into mine (upstream f205727b, 27 commits)"） |
| 版本 | `1.27.0-beta.2` |
| 形态 | Electron 桌面应用（Electron 45.3.2 / Node 24，ABI 150） |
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
| `electron@45.3.2` 二进制 | `https://npmmirror.com/mirrors/electron/45.3.2/electron-v45.3.2-win32-x64.zip` → 解压到 `node_modules/electron/dist`，写 `path.txt` = `electron.exe` |
| `better-sqlite3` | **v13.1.1 起改用 Node-API 并自带 `prebuilds/win32-x64.node`（跨 ABI，Node/Electron 通吃），装完即用、无需下载或编译**（v12 时代的 electron-vNNN tarball 方案作废；npmmirror 的 v13.1.1 目录也只有源码包，GitHub Releases 无预编译资产） |
| `dugite` 内置 git | `https://registry.npmmirror.com/-/binary/git-for-windows/v2.47.1.windows.1/MinGit-2.47.1-64-bit.zip` → 解压到 `node_modules/dugite/git`（确认有 `cmd/git.exe`） |
| `@vscode/ripgrep` 二进制 | npmmirror 没有镜像，改从本机 DSH 自带的同一版本拷贝：`D:\softwares\deepseek\resources\app.asar.unpacked\dsh\node_modules\@vscode\ripgrep-win32-x64\bin\rg.exe` → `node_modules/@vscode/ripgrep/bin/rg.exe`（`ripgrep 15.0.0`，正好是包期望的版本） |

`node-pty@1.1.0` 自带 `prebuilds/win32-x64/*.node`（Node-API，跨 ABI 稳定），无需编译。
esbuild 的 `@esbuild/win32-x64` 平台包随依赖装好，无需额外处理。

> 2026-12-29 升级记录：Electron 40 → 45.3.2（ABI 143 → **150**）、
> better-sqlite3 12.6.2 → 13.1.1（改 Node-API，见上表）、node-pty →
> 1.2.0-beta.19（仍自带 prebuilds）。读当前 Electron ABI 的办法：
> `$env:ELECTRON_RUN_AS_NODE=1; node_modules\electron\dist\electron.exe -e "console.log(process.versions.modules)"`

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

## 9. 分支模型：跟上上游 + 加自己的功能

### 9.1 两个分支

| 分支 | 作用 | 规则 |
|---|---|---|
| `main` | 上游 `dyad-sh/dyad` 的**只读镜像** | 永远只做 fast-forward，绝不在上面提交 |
| `mine` | 自己的功能分支（**当前所在分支**） | 日常开发全部在这里，本机脚本也在这上面 |

remote：

```
upstream  https://github.com/dyad-sh/dyad.git   ← 只 fetch
origin    （还没配）                             ← 以后推自己的 GitHub 时再加
```

想把改动备份/协作，先在自己的 GitHub 上建个空仓库，然后：

```powershell
git remote add origin https://github.com/<你的账号>/dyad.git
git push -u origin mine
```

### 9.2 拉上游更新

```powershell
cd E:\projects\deepseek\Dyad
powershell -ExecutionPolicy Bypass -File .\update-upstream.ps1            # merge（推荐，冲突一次解完）
powershell -ExecutionPolicy Bypass -File .\update-upstream.ps1 -Rebase    # rebase（历史线性，冲突要逐个提交解）
```

脚本流程：预检工作区干净 → `fetch upstream` → `main` 快进 → 合进 `mine` → 提示依赖是否变化。

冲突时：

- merge 模式：改完冲突文件 → `git add <文件>` → `git merge --continue`
- rebase 模式：改完 → `git add <文件>` → `git rebase --continue`
- 想放弃：`git merge --abort` / `git rebase --abort`

### 9.3 写完自己的功能

```powershell
git add -A
git commit -m "feat: 我的功能"
```

### 9.4 降低冲突的几条实操建议

1. **自有代码尽量放新文件**（比如 `src/local/` 下自成一块），对上游文件只做「加几行」的改动，
   别去重写上游函数——上游几乎每天在改这些文件。
2. **不要改上游已有依赖的版本**；新增依赖单独提交，方便出问题时回滚。
3. **更新要勤**：上游一天几十个 commit，攒三个月再合基本等于重写。一周一次最省力。
4. **更新后先看依赖**：脚本会提示 `package.json` / `package-lock.json` 有没有变；
   变了就重跑 `npm install --ignore-scripts`，并按第 2 节的表重新补二进制
   （Electron / better-sqlite3 的 ABI 可能跟着变）。
5. **重启才能生效的部分**：renderer 有 HMR，改了立刻见；主进程（`src/main*.ts`、`src/ipc/**`）
   要重启应用，而且 `.vite/build` 需要用 `npm start` 重新构建。

## 10. 汉化（i18n）进度与约定

### 10.1 命名空间

| 命名空间 | 文件 | 用途 |
|---|---|---|
| `common` | `locales/*/common.json` | 通用按钮、`nav`（侧栏导航）、`toggleMenu` 等 |
| `settings` | `settings.json` | 设置页、开关、`sections`/`sectionDescriptions`、`searchIndex`（设置搜索） |
| `chat` | `chat.json` | 聊天区、`queue`/`tokenBar`/`promoMessages`/`questionnaire`/`versionPane`/`chatCards` |
| `home` | `home.json` | 首页、顶栏、应用列表、灵感提示、连接器（`gitlab`/`cloudflare`）、`editTheme`/`addPlugin` |
| `errors` | `errors.json` | 主进程错误 |
| `preview` | `preview.json` | **新增**：预览面板（`annotator`/`visualEditing`/`tests`/`security`/`configure`/`deploy`/`webContents`…） |

zh-CN 为真实翻译；es / ko / pt-BR / tr 结构对齐、值暂用英文（`fallbackLng: en` 时行为一致）。

### 10.2 已完成的批次（`mine` 分支）

1. Settings 页 + 侧栏 + 聊天模式选择器
2. 首页 / 顶栏 / 聊天输入 / 应用列表 / 模型选择器
3. 设置搜索索引（50 条，中文关键词可搜）
4. 预览面板：标注、可视化编辑、工具栏、配置、安全、测试、部署
5. 聊天区：排队消息、Token 用量、推广条、问卷、附件菜单、辅助操作、图片生成、错误框、版本历史
6. 连接器：GitLab、Cloudflare
7. 对话框：编辑主题、自定义服务商、添加插件

### 10.3 批量汉化时的坑（下次接着做会用到）

- **`t()` 的 key 是字面量联合类型**：动态 key 需要 `as const` 或显式联合类型
  （参考 `PromoMessageId`、`QuestionnaireLabelKey`、`VisualLabelKey`）。
- **同一文件多个 `useTranslation`**：用别名避免覆盖，例如 `const { t: tTests } = useTranslation("preview")`。
- **模块级常量里不能调 hook**：`STATE_LABELS` 这类表要么保留英文，要么改成 key 在渲染处翻译。
- **`(t) => ...` 的 map 回调会与翻译函数 `t` 撞名**，改名参数即可。
- **表达式体箭头组件**（`const X = () => (<JSX/>)`）插 hook 前要改成块级函数体 + `return`。
- **错误匹配字符串不能翻译**：`error.includes("...")` 里的字面量必须保持英文。

### 10.4 剩余（约 10 个文件）

`GitHubConnector`、`VercelConnector`、`CoolifyConnector`、`SupabaseIntegration`、
`AIGeneratorTab`、`AppBlueprintVisuals`、`ChatMessage`、`TestAssertionsInput`、
`ProviderSettingsPage`、`ImageGeneratorDialog`。

### 10.5 验证方式

```powershell
# 类型检查（沙箱内可直接跑）
node node_modules\@typescript\native-preview\bin\tsgo.js -p tsconfig.app.json --noEmit

# 关键单测（需非沙箱环境，vitest 要 spawn worker）
node node_modules/vitest/vitest.mjs run src/i18n/test_gate_locales.test.ts src/pages/home.test.tsx
```


