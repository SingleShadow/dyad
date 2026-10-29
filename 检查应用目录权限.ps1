# 检查 / 修复 Dyad 应用目录的写权限
#
# 用法：
#   1) 双击运行：只做检查，不改任何东西
#   2) 需要修复时，用【管理员】打开 PowerShell：
#        powershell -ExecutionPolicy Bypass -File .\检查应用目录权限.ps1 -Fix "D:\你的\目录"
#
param(
    [string]$Path,
    [switch]$Fix
)

$ErrorActionPreference = "Continue"
$userName = $env:USERNAME

if (-not $Path) {
    $settings = "E:\projects\deepseek\.dyad-profile\user-settings.json"
    if (Test-Path $settings) {
        $json = Get-Content $settings -Raw | ConvertFrom-Json
        $Path = $json.customAppsFolder
    }
    if (-not $Path) {
        $Path = Join-Path $env:USERPROFILE "dyad-apps"
        Write-Host "设置里没有自定义目录，按默认目录检查：$Path" -ForegroundColor DarkGray
    }
    else {
        Write-Host "当前 Dyad 配置的应用目录：$Path" -ForegroundColor Cyan
    }
}

if (-not (Test-Path $Path)) {
    Write-Host "目录不存在：$Path" -ForegroundColor Red
    Write-Host "先在资源管理器里建好这个文件夹，再回到 Dyad 设置里选择它。" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "=== 权限检查 ===" -ForegroundColor Cyan
$aclText = (icacls $Path) -join "`n"

$hasUserAce = $aclText -match [regex]::Escape($userName)
if ($hasUserAce) {
    Write-Host "OK：目录里有 $userName 的显式权限条目，Dyad 可以正常写入。" -ForegroundColor Green
    exit 0
}

Write-Host "警告：没有找到 $userName 的显式权限条目。" -ForegroundColor Yellow
Write-Host "      只有组权限（Authenticated Users）时，Dyad 的 Electron 进程可能被拒绝写入，" -ForegroundColor Yellow
Write-Host "      表现就是创建应用时报 EPERM: operation not permitted, mkdir ..." -ForegroundColor Yellow
Write-Host ""

$grantArg = $userName + ":(OI)(CI)F"

if ($Fix) {
    Write-Host "正在添加权限：icacls `"$Path`" /grant `"$grantArg`"" -ForegroundColor Cyan
    icacls $Path /grant $grantArg
    if ($LASTEXITCODE -eq 0) {
        Write-Host "已添加。请重启 Dyad 后再试。" -ForegroundColor Green
    }
    else {
        Write-Host "添加失败：请确认是用【管理员】身份运行的。" -ForegroundColor Red
    }
    exit $LASTEXITCODE
}

Write-Host "修复方法（三选一）：" -ForegroundColor Cyan
Write-Host ""
Write-Host "  A. 以【管理员】打开 PowerShell，执行：" -ForegroundColor White
Write-Host ("     icacls `"$Path`" /grant `"$grantArg`"") -ForegroundColor Gray
Write-Host ""
Write-Host "  B. 或者用管理员运行本脚本并加 -Fix：" -ForegroundColor White
Write-Host ("     powershell -ExecutionPolicy Bypass -File .\检查应用目录权限.ps1 -Fix `"$Path`"") -ForegroundColor Gray
Write-Host ""
Write-Host "  C. 或者换一个天生可写的位置：" -ForegroundColor White
Write-Host "     - 用户目录下的任意文件夹，例如 C:\Users\$userName\dyad-apps" -ForegroundColor Gray
Write-Host "     - E:\projects\deepseek 之下的文件夹（这里已有你的显式权限）" -ForegroundColor Gray
