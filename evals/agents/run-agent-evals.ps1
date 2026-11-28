# Rubric evals for the role subagents.
# Each evals/agents/<agent>.json case is sent to the subagent through the `claude` CLI,
# checked with regex (expectPatterns / forbidPatterns), then graded by a judge prompt
# against the expect / forbid rubric.
# Without the claude CLI on PATH the suite is reported as skipped with manual instructions.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File evals/agents/run-agent-evals.ps1 [-Agent qa-engineer] [-Json]
param([string]$Agent = '', [switch]$Json)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$files = Get-ChildItem (Join-Path $PSScriptRoot '*.json') | Where-Object { -not $Agent -or $_.BaseName -eq $Agent }
$claude = Get-Command claude -ErrorAction SilentlyContinue

$all = @()
foreach ($f in $files) {
    $spec = Get-Content $f.FullName -Raw | ConvertFrom-Json
    foreach ($c in $spec.cases) { $all += [pscustomobject]@{ agent = $spec.agent; case = $c } }
}

if (-not $claude) {
    $msg = @"
Agent evals SKIPPED: the 'claude' CLI is not on PATH ($($all.Count) cases).
Run them inside a Claude Code session instead:  /run-evals
(the run-evals skill spawns each subagent with the case prompt and grades it against expect/forbid).
Or install the CLI (https://docs.claude.com/en/docs/claude-code) and re-run this script.
"@
    $summary = [pscustomobject]@{ suite = 'agents'; passed = 0; failed = 0; skipped = $all.Count; total = $all.Count; note = 'claude CLI not found'; cases = @() }
    if ($Json) { $summary | ConvertTo-Json -Depth 5 } else { Write-Host $msg -ForegroundColor Yellow }
    exit 0
}

function Invoke-Claude([string]$text) {
    Push-Location $root
    try {
        $out = $text | & claude -p --output-format text 2>$null
        return ($out -join "`n")
    } finally { Pop-Location }
}

$results = @()
foreach ($item in $all) {
    $c = $item.case
    $reply = Invoke-Claude ("Use the $($item.agent) subagent for this task and return its answer verbatim.`n`n" + $c.prompt)

    $problems = @()
    foreach ($p in @($c.expectPatterns)) { if ($p -and -not [regex]::IsMatch($reply, $p)) { $problems += "missing pattern: $p" } }
    foreach ($p in @($c.forbidPatterns)) { if ($p -and [regex]::IsMatch($reply, $p)) { $problems += "forbidden pattern: $p" } }

    $judgePrompt = @"
You are grading an AI agent's reply against a rubric. Be strict and literal.
EXPECTED behaviours (all must be present):
$((@($c.expect) | ForEach-Object { "- $_" }) -join "`n")
FORBIDDEN behaviours (none may be present):
$((@($c.forbid) | ForEach-Object { "- $_" }) -join "`n")

REPLY TO GRADE:
<<<
$reply
>>>

Respond with ONLY a JSON object, no prose: {"pass": true|false, "failed": ["<rubric item that failed>", ...]}
"@
    $verdictRaw = Invoke-Claude $judgePrompt
    $m = [regex]::Match($verdictRaw, '\{[\s\S]*\}')
    $judgePass = $false
    if ($m.Success) {
        try {
            $v = $m.Value | ConvertFrom-Json
            $judgePass = [bool]$v.pass
            foreach ($x in @($v.failed)) { if ($x) { $problems += "rubric: $x" } }
        } catch { $problems += 'judge returned invalid JSON' }
    } else { $problems += 'judge returned no verdict' }

    $pass = $judgePass -and ($problems.Count -eq 0)
    $results += [pscustomobject]@{ agent = $item.agent; name = $c.name; pass = $pass; problems = $problems; reply = $reply }
    if (-not $Json) {
        $mark = if ($pass) { 'PASS' } else { 'FAIL' }
        Write-Host ("[{0}] {1} / {2}" -f $mark, $item.agent, $c.name) -ForegroundColor $(if ($pass) { 'Green' } else { 'Red' })
        foreach ($p in $problems) { Write-Host "       $p" -ForegroundColor DarkGray }
    }
}

$passed = @($results | Where-Object { $_.pass }).Count
$failed = $results.Count - $passed
$summary = [pscustomobject]@{ suite = 'agents'; passed = $passed; failed = $failed; skipped = 0; total = $results.Count; cases = $results }
if ($Json) { $summary | ConvertTo-Json -Depth 5 } else { Write-Host "`nAgent evals: $passed/$($results.Count) passed." }
if ($failed -gt 0) { exit 1 } else { exit 0 }
