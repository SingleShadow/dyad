# 拉取上游 dyad-sh/dyad 的更新，并合进自己的分支 mine
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File .\update-upstream.ps1
#   powershell -ExecutionPolicy Bypass -File .\update-upstream.ps1 -Rebase
#
# 分支模型：
#   upstream/main  只读镜像，永远等于 dyad-sh/dyad 的 main
#   mine           自己的功能分支，日常都在这里改
#
# 脚本做的事：
#   1) git fetch upstream
#   2) main 快进到 upstream/main（只允许 fast-forward，绝不产生自己的提交）
#   3) 把 main 合进 mine（默认 merge；-Rebase 则 rebase）
#
# 冲突处理完记得： git add <文件> && git merge --continue   （rebase 则 git rebase --continue）

param(
  [switch]$Rebase,
  [switch]$NoFetch
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Invoke-Git {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Args)
  & git @Args
  if ($LASTEXITCODE -ne 0) { throw "git $($Args -join ' ') 失败（exit $LASTEXITCODE）" }
}

# 0) 预检：工作区必须干净，否则切分支会把半成品卷进来
$dirty = & git status --porcelain
if ($dirty) {
  Write-Host "工作区有未提交改动，先提交再更新：" -ForegroundColor Yellow
  $dirty | Select-Object -First 20 | ForEach-Object { Write-Host "  $_" }
  Write-Host "`n建议： git add -A; git commit -m 'wip: ...'" -ForegroundColor Yellow
  exit 1
}

$current = (& git branch --show-current).Trim()
if ($current -ne "mine" -and $current -ne "main") {
  Write-Host "当前在分支 '$current'，请先切到 mine 或 main 再跑本脚本。" -ForegroundColor Yellow
  exit 1
}

$beforeCommit = (& git rev-parse HEAD).Trim()

# 1) 拉取上游
# --force 是刻意的：本仓库的 main 是上游纯镜像，标签也应跟随上游。上游一旦移动
# 已有标签（如 v1.24.0 被挪到新提交），不带 --force 的 --tags 会拒绝覆盖并让
# 整个 fetch 失败，同步在第一步就中断、后面一步都不跑。
if (-not $NoFetch) {
  Write-Host "[1/4] 拉取上游 ..." -ForegroundColor Cyan
  Invoke-Git fetch upstream --prune --tags --force
}

# 2) main 快进
Write-Host "[2/4] main 快进到 upstream/main ..." -ForegroundColor Cyan
Invoke-Git checkout main
try {
  Invoke-Git merge --ff-only upstream/main
} catch {
  Write-Host "main 无法快进：它上面应该有本地提交。main 必须是上游的纯镜像，请先把它重置回 upstream/main。" -ForegroundColor Red
  exit 1
}
$upstreamHead = (& git log -1 --format="%h %s" main)
Write-Host "    main = $upstreamHead"

# 3) 合回 mine
Write-Host "[3/4] 把 main 合进 mine ..." -ForegroundColor Cyan
Invoke-Git checkout mine
if ($Rebase) {
  Invoke-Git rebase main
} else {
  Invoke-Git merge main --no-edit
}

# 4) 依赖是否变了
Write-Host "[4/4] 检查依赖变化 ..." -ForegroundColor Cyan
$changed = & git diff --name-only "$beforeCommit..HEAD" -- package.json package-lock.json
if ($changed) {
  Write-Host "  package.json / lock 有变化，记得重装依赖：" -ForegroundColor Yellow
  Write-Host "  npm install --ignore-scripts   （本机还需要补二进制，见 SETUP-LOCAL.md）" -ForegroundColor Yellow
} else {
  Write-Host "  依赖没变。"
}

Write-Host "`n最近提交：" -ForegroundColor Cyan
& git log --oneline -5
Write-Host "`n完成。当前分支：$((& git branch --show-current).Trim())"
