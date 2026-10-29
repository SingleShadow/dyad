# 让新创建的 Dyad 应用能立刻跑起来
#
# 背景（本机实测）：
#   1) Dyad 生成的 pnpm-workspace.yaml 带 `minimumReleaseAge: 1440`；且 pnpm 12
#      遇到被忽略的构建脚本时会把 allowBuilds 覆盖成占位符
#      （"set this to true or false"），导致 esbuild / @swc/core 的原生二进制
#      装不出来，vite 一启动就崩（0xC0000409）。
#   2) Dyad 每次 Run 都会先 `pnpm install` 再 `pnpm run dev`；安装命令带一组
#      --config.* 参数会改变 pnpm 的配置哈希，导致每次重装并重新下载几百个包，
#      在本机网速下必然超过“预览就绪”等待窗口，报：
#        The app process exited before the preview became ready
#
# 本脚本做两件事：
#   A. 重置每个应用的 pnpm-workspace.yaml（allowBuilds 全开 + minimumReleaseAge 0）
#      并跑完 pnpm install
#   B. 给数据库里的应用写入自定义命令，绕开每次 Run 的 pnpm 安装/校验：
#        安装命令 = echo（跳过）
#        启动命令 = node node_modules/vite/bin/vite.js
#      （B 需要 Dyad 处于停止状态，数据库要独占写）
#
# 用法（在 Dyad 里点 Run 失败后执行一次即可）：
#   powershell -ExecutionPolicy Bypass -File .\准备新应用.ps1
#   powershell -ExecutionPolicy Bypass -File .\准备新应用.ps1 -Name quillwork
#   powershell -ExecutionPolicy Bypass -File .\准备新应用.ps1 -SkipCommands
#
param(
    [string]$Root = "E:\projects\deepseek\dyad-apps",
    [string]$Name,
    [switch]$SkipCommands
)

$ErrorActionPreference = "Continue"

$workspaceYaml = @"
allowBuilds:
  '@swc/core': true
  esbuild: true
  '@rolldown/binding': true
  lightningcss: true

packages:
  - .

minimumReleaseAge: 0
"@

$installCmd = "echo deps already installed (skipped by local setup)"
$startCmd = "node node_modules/vite/bin/vite.js"

if (-not (Test-Path $Root)) {
    Write-Host "应用根目录不存在：$Root" -ForegroundColor Red
    exit 1
}

$apps = if ($Name) { @(Get-Item (Join-Path $Root $Name) -ErrorAction SilentlyContinue) }
else { Get-ChildItem $Root -Directory }

if (-not $apps -or $apps.Count -eq 0) {
    Write-Host "没有找到要处理的应用目录。" -ForegroundColor Yellow
    exit 1
}

foreach ($app in $apps) {
    Write-Host ""
    Write-Host "=== 处理 $($app.Name) ===" -ForegroundColor Cyan

    $ws = Join-Path $app.FullName "pnpm-workspace.yaml"
    Set-Content -Path $ws -Value $workspaceYaml -Encoding UTF8 -NoNewline
    Write-Host "  pnpm-workspace.yaml 已重置（allowBuilds 全开、minimumReleaseAge 0）" -ForegroundColor Green

    if (-not (Test-Path (Join-Path $app.FullName "package.json"))) {
        Write-Host "  缺少 package.json（目录可能被清空过），尝试从 git 恢复…" -ForegroundColor Yellow
        Push-Location $app.FullName
        git checkout -- . 2>&1 | Out-Null
        Pop-Location
        if (-not (Test-Path (Join-Path $app.FullName "package.json"))) {
            Write-Host "  恢复失败，跳过该应用" -ForegroundColor Red
            continue
        }
    }

    Write-Host "  安装依赖（网络慢时可能需要几分钟）…" -ForegroundColor Gray
    Push-Location $app.FullName
    $out = pnpm install 2>&1
    $code = $LASTEXITCODE
    Pop-Location
    if ($code -eq 0) {
        Write-Host ("  依赖就绪：" + ($out | Select-Object -Last 1)) -ForegroundColor Green
    }
    else {
        Write-Host "  安装失败（exit $code）：" -ForegroundColor Red
        $out | Select-Object -Last 6 | ForEach-Object { Write-Host "    $_" -ForegroundColor DarkGray }
    }
}

if (-not $SkipCommands) {
    Write-Host ""
    Write-Host "=== 写入应用的自定义安装/启动命令 ===" -ForegroundColor Cyan

    $running = Get-Process electron -ErrorAction SilentlyContinue |
        Where-Object { $_.Path -like "$PSScriptRoot\*" }
    if ($running) {
        Write-Host "  Dyad 正在运行，数据库需要独占写入。" -ForegroundColor Yellow
        Write-Host "  请先关闭 Dyad 再重跑，或用 -SkipCommands 只处理依赖。" -ForegroundColor Yellow
    }
    else {
        $script = Join-Path $PSScriptRoot "..\.dyad-tools\set-app-commands-from-config.mjs"
        if (-not (Test-Path $script)) {
            Write-Host "  找不到 $script，跳过命令写入" -ForegroundColor Yellow
        }
        else {
            $env:ELECTRON_RUN_AS_NODE = "1"
            Push-Location $PSScriptRoot
            & ".\node_modules\electron\dist\electron.exe" $script $installCmd $startCmd
            Pop-Location
            Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
        }
    }
}

Write-Host ""
Write-Host "完成。回 Dyad 重新点 Run 即可。" -ForegroundColor Cyan
