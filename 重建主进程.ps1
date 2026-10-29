# 重建 Dyad 主进程与 preload bundle
#
# Windows 上没有可用的 `npm start`（scripts/start-supervisor.mjs 是 macOS 专用），
# 而主进程/preload 改动不会热更新，必须重新构建 .vite/build 才生效。
#
# 本脚本用 vite.main.build.mts / vite.preload.build.mts 复刻 forge 的构建配置
# （external 含 electron、resolve.conditions=["node"]、outDir=.vite/build 等）。
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File .\重建主进程.ps1
#   powershell -ExecutionPolicy Bypass -File .\重建主进程.ps1 -Restart
param(
    [switch]$Restart
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
Set-Location $root

# esbuild 需要可写临时目录，沙箱/权限受限时用仓库内的
$tmp = Join-Path $root ".tmp-temp"
New-Item -ItemType Directory -Path $tmp -Force | Out-Null
$env:TEMP = $tmp
$env:TMP = $tmp

Write-Host "[1/2] 构建主进程 bundle ..." -ForegroundColor Cyan
& npx vite build --config vite.main.build.mts
if ($LASTEXITCODE -ne 0) { throw "主进程构建失败" }

Write-Host "[2/2] 构建 preload bundle ..." -ForegroundColor Cyan
& npx vite build --config vite.preload.build.mts
if ($LASTEXITCODE -ne 0) { throw "preload 构建失败" }

Write-Host "构建完成：.vite/build" -ForegroundColor Green
Write-Host "  提示：preload 决定了渲染进程可调用的 IPC 通道白名单，" -ForegroundColor DarkGray
Write-Host "        主进程新增通道后必须一起重建，否则会得到 Invalid channel。" -ForegroundColor DarkGray

if ($Restart) {
    Write-Host "重启 Dyad ..." -ForegroundColor Cyan
    Get-Process electron -ErrorAction SilentlyContinue |
        Where-Object { $_.Path -like "$root\*" } |
        Stop-Process -Force -ErrorAction SilentlyContinue
    $vite = (Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue |
        Select-Object -First 1).OwningProcess
    if ($vite) { Stop-Process -Id $vite -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 3
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root "start-dyad.ps1")
}
