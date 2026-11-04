# 启动 Dyad（Electron 开发模式，本机可用版本）
#
# 用法（必须在不受 DSH 沙箱限制的窗口里跑，否则 Electron 建窗口会 EPERM）：
#   powershell -ExecutionPolicy Bypass -File .\start-dyad.ps1
#
# 做的事：
#   1) 确保 vite 渲染进程 dev server 在 127.0.0.1:5173（没起就起）
#   2) 启动 Electron 主进程，加载 .vite/build 里已构建好的 main_bootstrap
#   3) 前台等待 Electron 退出（关窗口即结束本脚本）
#
# 为什么不直接用 `npm start`：本机 forge 会打印「Launched Electron app」然后
# Electron 立刻退出，不给原因；手工启动等价且可控。细节见 SETUP-LOCAL.md。

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$logs = Join-Path $root ".tmp-logs"
$tmp  = Join-Path $root ".tmp-temp"
# Chromium profile 必须放在 vite 项目根之外，否则 vite 会监听里面不停变动的缓存
# 文件，刷出成百上千次 page reload 后 EBUSY 崩掉。
$ud   = Join-Path (Split-Path $root -Parent) ".dyad-profile"
New-Item -ItemType Directory -Force $logs, $tmp, $ud | Out-Null

$env:TEMP  = $tmp
$env:TMP   = $tmp
$env:NODE_ENV              = "development"
$env:DYAD_SKIP_NATIVE_REBUILD = "true"
# NODE_ENV=development 时 dyad 会用这个变量覆盖 app.setPath("userData")，
# 从而把 Chromium 的 Cookies/Network 等写进它，而不是仓库里的 ./userData。
$env:DYAD_DEV_USER_DATA_DIR = $ud
$env:npm_config_cache      = Join-Path $root ".npm-cache"
$env:ELECTRON_CACHE        = Join-Path $root ".electron-cache"
$env:electron_config_cache = Join-Path $root ".electron-cache"

# DSH 会注入 ELECTRON_RUN_AS_NODE=1；不清掉 Electron 会退化成纯 Node，窗口永远不出来。
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue

function Test-Http([string]$url) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    return ($r.StatusCode -eq 200)
  } catch { return $false }
}

if (-not (Test-Path (Join-Path $root ".vite\build\main_bootstrap.js"))) {
  throw "缺少 .vite/build/main_bootstrap.js：先在一个非沙箱窗口里跑一次 `npm start` 让它完成构建。"
}

# ---------- 1) 渲染进程 dev server ----------
# 端口固定 5174：5173 常被同工作区的其它 vite 项目占用，而主进程 bundle 里
# 烧死了这个 URL（见 vite.main.build.mts 的 DEV_SERVER_URL）。若端口不一致，
# Dyad 窗口会加载成别的项目。改端口后必须重建主进程 bundle。
$vitePort = 5174
$viteUrl = "http://127.0.0.1:$vitePort/"
$viteProc = $null
if (-not (Test-Http $viteUrl)) {
  Write-Host "[1/2] starting vite dev server on 127.0.0.1:$vitePort ..."
  $viteProc = Start-Process -FilePath "node" `
    -ArgumentList "node_modules/vite/bin/vite.js", "--config", "vite.renderer.config.mts", "--port", "$vitePort", "--strictPort" `
    -WorkingDirectory $root `
    -RedirectStandardOutput (Join-Path $logs "vite.log") `
    -RedirectStandardError  (Join-Path $logs "vite.err.log") `
    -WindowStyle Hidden -PassThru

  $ok = $false
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Milliseconds 500
    if (Test-Http $viteUrl) { $ok = $true; break }
  }
  if (-not $ok) { throw "vite dev server 没能在 $vitePort 起来，见 .tmp-logs\vite.err.log" }
} else {
  Write-Host "[1/2] vite dev server 已在 127.0.0.1:$vitePort 运行"
}

# ---------- 2) Electron 主进程 ----------
Write-Host "[2/2] launching Electron ..."
$electron = Join-Path $root "node_modules\electron\dist\electron.exe"
$proc = Start-Process -FilePath $electron `
  -ArgumentList $root, "--no-sandbox", "--remote-debugging-port=9222" `
  -WorkingDirectory $root `
  -RedirectStandardOutput (Join-Path $logs "electron.log") `
  -RedirectStandardError  (Join-Path $logs "electron.err.log") `
  -PassThru

$proc.Id | Set-Content (Join-Path $logs "electron.pid")
Write-Host "Electron PID = $($proc.Id)；关掉窗口即结束。"

Wait-Process -Id $proc.Id
Write-Host "Electron 已退出 (exitcode=$($proc.ExitCode))。"

if ($viteProc -and -not $viteProc.HasExited) {
  Stop-Process -Id $viteProc.Id -Force -ErrorAction SilentlyContinue
  Write-Host "vite dev server 已停止。"
}
