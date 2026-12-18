# Headless self-healing loop: run gates -> on failure ask the bug-fixer subagent for ONE fix -> repeat.
# Stops when gates are green, maxIterations is reached, the same failure repeats with no progress,
# or the total time budget runs out. Each fix attempt has its own time limit: if it hangs it is
# killed and the loop moves on to the next iteration instead of waiting forever.
# Limits live in project.config.json "loop": gateTimeoutSec, iterationTimeoutMin, totalBudgetMin.
# Needs the `claude` CLI on PATH; otherwise prints how to run the in-app loop instead.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File loops/bug-fix-loop.ps1 [-MaxIterations 5] [-IncludeBacklog] [-IterationTimeoutMin 30] [-TotalBudgetMin 120]
param([int]$MaxIterations = 0, [switch]$IncludeBacklog, [int]$IterationTimeoutMin = 0, [int]$TotalBudgetMin = 0)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$cfg = Get-Content (Join-Path $root 'project.config.json') -Raw | ConvertFrom-Json
if ($MaxIterations -le 0) { $MaxIterations = [int]$cfg.loop.maxIterations }
if ($MaxIterations -le 0) { $MaxIterations = 5 }
$gates = Join-Path $PSScriptRoot 'run-gates.ps1'
$logDir = Join-Path $PSScriptRoot 'logs'
$statePath = Join-Path $logDir 'loop-state.json'
. (Join-Path $PSScriptRoot 'lib\timeout.ps1')
$limits = Get-LoopLimits $root
if ($IterationTimeoutMin -le 0) { $IterationTimeoutMin = $limits.iterationTimeoutMin }
if ($TotalBudgetMin -le 0) { $TotalBudgetMin = $limits.totalBudgetMin }
$deadline = (Get-Date).AddMinutes($TotalBudgetMin)
$timeouts = 0
Write-Host "Limits: $IterationTimeoutMin min per fix attempt, $TotalBudgetMin min in total, $($limits.gateTimeoutSec) s per gate."

function Invoke-Gates {
    $null = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $gates -Json
    $code = $LASTEXITCODE
    $s = Get-Content (Join-Path $logDir 'last-gates.json') -Raw | ConvertFrom-Json
    return [pscustomobject]@{ code = $code; summary = $s }
}

function Get-OpenBugCount {
    $bugs = Join-Path $root 'bugs\BUGS.md'
    if (-not (Test-Path $bugs)) { return 0 }
    $text = Get-Content $bugs -Raw
    $open = [regex]::Match($text, '(?s)## Open(.*?)(## Fixed|$)').Groups[1].Value
    return ([regex]::Matches($open, '(?im)^- Status:\s*(open|in-progress)\b')).Count
}

$claude = Get-Command claude -ErrorAction SilentlyContinue
$history = @()

for ($i = 1; $i -le $MaxIterations; $i++) {
    if ((Get-Date) -ge $deadline) {
        Write-Host "`nTime budget of $TotalBudgetMin min used up after $($i - 1) iteration(s). Concluding." -ForegroundColor Yellow
        break
    }
    Write-Host "`n=== Bug-fix loop iteration $i / $MaxIterations ===" -ForegroundColor Cyan
    $g = Invoke-Gates
    $overall = $g.summary.overall
    $openBugs = if ($IncludeBacklog) { Get-OpenBugCount } else { 0 }
    Write-Host "Gates: $overall   Open bugs considered: $openBugs"

    if ($overall -eq 'not-configured') {
        Write-Host 'Gates are not configured yet (project.config.json). Nothing to fix. Run the design-architecture skill first.' -ForegroundColor Yellow
        exit 0
    }
    if ($overall -eq 'pass' -and $openBugs -eq 0) {
        Write-Host 'All green. Loop finished.' -ForegroundColor Green
        exit 0
    }

    $failing = @($g.summary.gates | Where-Object { $_.status -eq 'fail' } | ForEach-Object { $_.gate })
    $signature = if ($failing.Count) { 'gates:' + ($failing -join ',') } else { "backlog:$openBugs" }
    $history += $signature
    [pscustomobject]@{ iteration = $i; target = $signature; lastResult = $overall; log = $g.summary.log; timestamp = (Get-Date).ToString('s') } |
        ConvertTo-Json | Set-Content -Path $statePath -Encoding UTF8

    # No progress guard: same failure signature three iterations running -> stop and hand to a human.
    if ($history.Count -ge 3 -and (@($history | Select-Object -Last 3 | Sort-Object -Unique)).Count -eq 1) {
        Write-Host "No progress: '$signature' failed 3 times in a row. Stopping. See $($g.summary.log)" -ForegroundColor Red
        exit 1
    }

    if (-not $claude) {
        Write-Host @"
The 'claude' CLI is not on PATH, so this script cannot call the bug-fixer headlessly.
Run the loop inside Claude Code instead:
    /loop 30m /bug-fix-loop        (fixed interval)
    /loop /bug-fix-loop            (self-paced)
Failing gate log: $($g.summary.log)
"@ -ForegroundColor Yellow
        exit 1
    }

    $prompt = @"
Use the bug-fixer subagent. Fix exactly ONE problem, following .claude/agents/bug-fixer.md and CLAUDE.md.
Failing gates: $($failing -join ', ')
Gate log: $($g.summary.log)
$(if ($IncludeBacklog -and -not $failing.Count) { 'No gate is failing; take the highest-severity open item in bugs/BUGS.md.' })
Do not edit evals/, .claude/, or project.config.json. Do not skip or weaken tests.
When done, run loops/run-gates.ps1 and report root cause, files changed, test added and the gate result.
"@
    # CLAUDE_LOOP_MODE makes guard-files.ps1 write-protect gates and evals for this run.
    # The attempt gets the smaller of its own limit and what is left of the total budget.
    $left = [int][math]::Floor(($deadline - (Get-Date)).TotalSeconds)
    $limitSec = [math]::Min($IterationTimeoutMin * 60, [math]::Max($left, 60))
    $promptFile = Join-Path $logDir "loop-prompt-$i.txt"
    Set-Content -Path $promptFile -Value $prompt -Encoding UTF8
    $env:CLAUDE_LOOP_MODE = '1'
    try {
        $r = Invoke-WithTimeout -Command 'claude -p --output-format text' -Seconds $limitSec -WorkDir $root -StdinFile $promptFile
        $r.out | ForEach-Object { Write-Host $_ }
    } finally {
        Remove-Item Env:\CLAUDE_LOOP_MODE -ErrorAction SilentlyContinue
        Remove-Item $promptFile -Force -ErrorAction SilentlyContinue
    }
    if ($r.timedOut) {
        $timeouts++
        Write-Host "Fix attempt $i hit its $([math]::Round($limitSec / 60)) min limit and was stopped. Moving on." -ForegroundColor Yellow
        # Two hung attempts in a row on the same failure: stop rather than burn the budget.
        if ($timeouts -ge 2 -and (@($history | Select-Object -Last 2 | Sort-Object -Unique)).Count -eq 1) {
            Write-Host "Two attempts in a row timed out on '$signature'. Concluding; hand this one to a human." -ForegroundColor Red
            break
        }
    } else { $timeouts = 0 }
}

$final = Invoke-Gates
Write-Host "`nLoop ended (iterations, time budget or timeouts). Final gates: $($final.summary.overall)" -ForegroundColor $(if ($final.summary.overall -eq 'pass') { 'Green' } else { 'Red' })
if ($final.summary.overall -eq 'fail') { exit 1 } else { exit 0 }
