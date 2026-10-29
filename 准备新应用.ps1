# 让新创建的 Dyad 应用能立刻跑起来
#
# 问题：
#   1) Dyad 生成的应用里 pnpm-workspace.yaml 带 `minimumReleaseAge: 1440`
#      （24 小时发布隔离的供应链策略），会让每次 `pnpm dev` 重新解析/下载依赖，
#      网速慢时远超 Dyad 的"预览就绪"等待窗口，于是报
#      "The app process exited before the preview became ready"。
#   2) 新应用第一次启动还需要完整安装依赖，同样可能超时。
#
# 用法（在 Dyad 里点 Run 失败后执行一次即可）：
#   powershell -ExecutionPolicy Bypass -File .\准备新应用.ps1
#   powershell -ExecutionPolicy Bypass -File .\准备新应用.ps1 -Name hunt-board
#
param(
    [string]$Root = "E:\projects\deepseek\dyad-apps",
    [string]$Name
)

$ErrorActionPreference = "Continue"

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
    if (Test-Path $ws) {
        $content = Get-Content $ws -Raw
        if ($content -match "minimumReleaseAge:\s*(\d+)") {
            $old = $Matches[1]
            if ($old -ne "0") {
                $new = $content -replace "minimumReleaseAge:\s*\d+", "minimumReleaseAge: 0"
                Set-Content -Path $ws -Value $new -Encoding UTF8 -NoNewline
                Write-Host "  minimumReleaseAge: $old -> 0" -ForegroundColor Green
            }
            else {
                Write-Host "  minimumReleaseAge 已经是 0" -ForegroundColor DarkGray
            }
        }
    }
    else {
        Write-Host "  没有 pnpm-workspace.yaml，跳过" -ForegroundColor DarkGray
    }

    if (-not (Test-Path (Join-Path $app.FullName "package.json"))) {
        Write-Host "  缺少 package.json（应用目录可能被清空），尝试从 git 恢复…" -ForegroundColor Yellow
        Push-Location $app.FullName
        git checkout -- . 2>&1 | Out-Null
        Pop-Location
        if (Test-Path (Join-Path $app.FullName "package.json")) {
            Write-Host "  已从 git 恢复" -ForegroundColor Green
        }
        else {
            Write-Host "  恢复失败，需要重新生成应用" -ForegroundColor Red
            continue
        }
    }

    Write-Host "  安装依赖（网络慢时可能需要几分钟）…" -ForegroundColor Gray
    Push-Location $app.FullName
    $out = pnpm install 2>&1
    $code = $LASTEXITCODE
    Pop-Location
    if ($code -eq 0) {
        $tail = ($out | Select-Object -Last 1)
        Write-Host "  依赖就绪：$tail" -ForegroundColor Green
    }
    else {
        Write-Host "  安装失败（exit $code）：" -ForegroundColor Red
        $out | Select-Object -Last 6 | ForEach-Object { Write-Host "    $_" -ForegroundColor DarkGray }
    }
}

Write-Host ""
Write-Host "完成。回 Dyad 重新点 Run 即可。" -ForegroundColor Cyan
