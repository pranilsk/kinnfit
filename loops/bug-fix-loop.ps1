# Headless self-healing loop: run gates -> on failure ask the bug-fixer subagent for ONE fix -> repeat.
# Stops when gates are green, maxIterations is reached, or the same failure repeats with no progress.
# Needs the `claude` CLI on PATH; otherwise prints how to run the in-app loop instead.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File loops/bug-fix-loop.ps1 [-MaxIterations 5] [-IncludeBacklog]
param([int]$MaxIterations = 0, [switch]$IncludeBacklog)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$cfg = Get-Content (Join-Path $root 'project.config.json') -Raw | ConvertFrom-Json
if ($MaxIterations -le 0) { $MaxIterations = [int]$cfg.loop.maxIterations }
if ($MaxIterations -le 0) { $MaxIterations = 5 }
$gates = Join-Path $PSScriptRoot 'run-gates.ps1'
$logDir = Join-Path $PSScriptRoot 'logs'
$statePath = Join-Path $logDir 'loop-state.json'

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
    $env:CLAUDE_LOOP_MODE = '1'
    try {
        Push-Location $root
        $prompt | & claude -p --output-format text
    } finally {
        Pop-Location
        Remove-Item Env:\CLAUDE_LOOP_MODE -ErrorAction SilentlyContinue
    }
}

$final = Invoke-Gates
Write-Host "`nReached maxIterations ($MaxIterations). Final gates: $($final.summary.overall)" -ForegroundColor $(if ($final.summary.overall -eq 'pass') { 'Green' } else { 'Red' })
if ($final.summary.overall -eq 'fail') { exit 1 } else { exit 0 }
