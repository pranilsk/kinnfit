# Runs every eval suite and writes a combined report to evals/results/<timestamp>.json.
#   guardrails : hook allow/block cases (deterministic, always runs)
#   gates      : quality gates from project.config.json (app health)
#   agents     : subagent rubric evals (needs the claude CLI, otherwise skipped)
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File evals/run-evals.ps1 [-SkipAgents]
param([switch]$SkipAgents)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$resultsDir = Join-Path $PSScriptRoot 'results'
if (-not (Test-Path $resultsDir)) { New-Item -ItemType Directory -Path $resultsDir | Out-Null }
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'

function Invoke-Suite([string]$script, [string[]]$extra) {
    $args2 = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $script) + $extra
    $out = & powershell.exe @args2
    $code = $LASTEXITCODE
    $text = ($out -join "`n")
    $m = [regex]::Match($text, '\{[\s\S]*\}\s*$')
    if (-not $m.Success) { return [pscustomobject]@{ passed = 0; failed = 1; skipped = 0; total = 1; note = "no JSON output (exit $code)" } }
    return ($m.Value | ConvertFrom-Json)
}

$suites = @()

Write-Host '== Guardrail evals ==' -ForegroundColor Cyan
$g = Invoke-Suite (Join-Path $PSScriptRoot 'guardrails\run-guardrail-evals.ps1') @('-Json')
$suites += [pscustomobject]@{ suite = 'guardrails'; passed = $g.passed; failed = $g.failed; skipped = $g.skipped; detail = $g }
Write-Host ("   {0} passed, {1} failed" -f $g.passed, $g.failed)

Write-Host '== Quality gates ==' -ForegroundColor Cyan
$q = Invoke-Suite (Join-Path $root 'loops\run-gates.ps1') @('-Json', '-ContinueOnFail')
$gp = @($q.gates | Where-Object { $_.status -eq 'pass' }).Count
$gf = @($q.gates | Where-Object { $_.status -eq 'fail' }).Count
$gs = @($q.gates | Where-Object { $_.status -ne 'pass' -and $_.status -ne 'fail' }).Count
$suites += [pscustomobject]@{ suite = 'gates'; passed = $gp; failed = $gf; skipped = $gs; detail = $q }
Write-Host ("   overall={0}: {1} passed, {2} failed, {3} not configured/skipped" -f $q.overall, $gp, $gf, $gs)

if (-not $SkipAgents) {
    Write-Host '== Agent rubric evals ==' -ForegroundColor Cyan
    $a = Invoke-Suite (Join-Path $PSScriptRoot 'agents\run-agent-evals.ps1') @('-Json')
    $suites += [pscustomobject]@{ suite = 'agents'; passed = $a.passed; failed = $a.failed; skipped = $a.skipped; detail = $a }
    $note = if ($a.note) { " ($($a.note))" } else { '' }
    Write-Host ("   {0} passed, {1} failed, {2} skipped{3}" -f $a.passed, $a.failed, $a.skipped, $note)
}

$report = [pscustomobject]@{ timestamp = $stamp; suites = $suites }
$outFile = Join-Path $resultsDir "$stamp.json"
$report | ConvertTo-Json -Depth 8 | Set-Content -Path $outFile -Encoding UTF8

# Regression check against the previous report.
$prev = Get-ChildItem $resultsDir -Filter '*.json' | Where-Object { $_.FullName -ne $outFile } | Sort-Object Name | Select-Object -Last 1
if ($prev) {
    $old = Get-Content $prev.FullName -Raw | ConvertFrom-Json
    foreach ($s in $suites) {
        $o = $old.suites | Where-Object { $_.suite -eq $s.suite }
        if ($o -and $s.failed -gt $o.failed) { Write-Host ("REGRESSION in {0}: failures {1} -> {2}" -f $s.suite, $o.failed, $s.failed) -ForegroundColor Red }
    }
}

$totalFailed = ($suites | Measure-Object -Property failed -Sum).Sum
Write-Host ""
Write-Host "Report: $outFile"
if ($totalFailed -gt 0) { Write-Host "EVALS FAILED ($totalFailed)" -ForegroundColor Red; exit 1 }
Write-Host 'EVALS OK' -ForegroundColor Green
exit 0
