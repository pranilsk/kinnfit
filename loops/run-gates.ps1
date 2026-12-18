# Runs the quality gates from project.config.json in gateOrder.
# Exit 0 = all configured gates passed (or none configured yet, with a warning).
# Exit 1 = a gate failed. Exit 3 = config problem.
# Writes a full log to loops/logs/gates-<timestamp>.log and loops/logs/last-gates.json.
# Every gate has a time limit (loop.gateTimeoutSec in project.config.json, default 900 s, or -TimeoutSec).
# A gate that runs past it is killed with everything it started and counts as failed (exit 124).
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File loops/run-gates.ps1 [-Only test] [-Json] [-ContinueOnFail] [-TimeoutSec 600]
param([string]$Only = '', [switch]$Json, [switch]$ContinueOnFail, [int]$TimeoutSec = 0)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$cfgPath = Join-Path $root 'project.config.json'
$logDir = Join-Path $PSScriptRoot 'logs'
if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir | Out-Null }
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$logFile = Join-Path $logDir "gates-$stamp.log"
. (Join-Path $PSScriptRoot 'lib\timeout.ps1')
if ($TimeoutSec -le 0) { $TimeoutSec = (Get-LoopLimits $root).gateTimeoutSec }

function Write-Log([string]$line, [string]$color = 'Gray') {
    if (-not $Json) { Write-Host $line -ForegroundColor $color }
    Add-Content -Path $logFile -Value $line -Encoding UTF8
}

try {
    $cfg = Get-Content $cfgPath -Raw | ConvertFrom-Json
} catch {
    Write-Host "ERROR: cannot read project.config.json: $($_.Exception.Message)" -ForegroundColor Red
    exit 3
}

$order = @($cfg.gateOrder)
if ($Only) { $order = @($Only) }
$results = @()
$configured = 0
$failed = $false

Write-Log "== Quality gates ($stamp) ==" 'Cyan'
foreach ($gate in $order) {
    $cmd = [string]$cfg.gates.$gate
    if ([string]::IsNullOrWhiteSpace($cmd)) {
        Write-Log ("[SKIP] {0,-10} not configured" -f $gate) 'DarkYellow'
        $results += [pscustomobject]@{ gate = $gate; status = 'not-configured'; exitCode = $null; seconds = 0 }
        continue
    }
    if ($failed -and -not $ContinueOnFail) {
        Write-Log ("[SKIP] {0,-10} skipped after earlier failure" -f $gate) 'DarkGray'
        $results += [pscustomobject]@{ gate = $gate; status = 'skipped'; exitCode = $null; seconds = 0 }
        continue
    }
    $configured++
    Write-Log ("[RUN ] {0,-10} {1}" -f $gate, $cmd) 'Cyan'
    # cmd /c gives consistent behaviour for npm/npx/pytest style commands on Windows.
    $r = Invoke-WithTimeout -Command $cmd -Seconds $TimeoutSec -WorkDir $root
    $out = $r.out
    $code = $r.code
    foreach ($l in @($out)) { Add-Content -Path $logFile -Value ("    " + $l) -Encoding UTF8 }
    $secs = $r.seconds
    if ($r.timedOut) { Write-Log ("[TIME] {0,-10} stopped after the {1}s limit" -f $gate, $TimeoutSec) 'Red' }
    if ($code -eq 0) {
        Write-Log ("[PASS] {0,-10} ({1}s)" -f $gate, $secs) 'Green'
        $status = 'pass'
    } else {
        $failed = $true
        Write-Log ("[FAIL] {0,-10} exit {1} ({2}s)" -f $gate, $code, $secs) 'Red'
        # Show the tail of the output so the caller (human or bug-fixer) sees the error.
        @($out) | Select-Object -Last 30 | ForEach-Object { if (-not $Json) { Write-Host "    $_" -ForegroundColor DarkGray } }
        $status = 'fail'
    }
    $results += [pscustomobject]@{ gate = $gate; status = $status; exitCode = $code; seconds = $secs; timedOut = [bool]$r.timedOut }
}

$overall = if ($failed) { 'fail' } elseif ($configured -eq 0) { 'not-configured' } else { 'pass' }
$summary = [pscustomobject]@{ timestamp = $stamp; overall = $overall; log = $logFile; gates = $results }
$summary | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $logDir 'last-gates.json') -Encoding UTF8

if ($overall -eq 'not-configured') {
    Write-Log "WARNING: no gates configured. The architect sets them in project.config.json (see _examples)." 'Yellow'
}
Write-Log "RESULT: $overall  (log: $logFile)" $(if ($overall -eq 'fail') { 'Red' } elseif ($overall -eq 'pass') { 'Green' } else { 'Yellow' })
if ($Json) { $summary | ConvertTo-Json -Depth 4 }
if ($failed) { exit 1 } else { exit 0 }
