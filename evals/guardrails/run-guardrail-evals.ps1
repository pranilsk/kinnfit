# Feeds sample PreToolUse payloads to the guard hooks and checks allow/block.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File evals/guardrails/run-guardrail-evals.ps1 [-Json]
# Exit 0 when every case matches, 1 otherwise. Windows PowerShell 5.1 compatible.
param([switch]$Json)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path.TrimEnd('\')
$rootFwd = $root -replace '\\', '/'
$hooks = @{
    command = Join-Path $root '.claude\hooks\guard-command.ps1'
    files   = Join-Path $root '.claude\hooks\guard-files.ps1'
}

# Secret-shaped fixtures are assembled here so no literal secret is stored in cases.json.
$fixtures = @{
    '{{AWS_KEY}}'     = 'AKIA' + ('Q' * 16)
    '{{GH_TOKEN}}'    = 'ghp_' + ('a1' * 18)
    '{{PRIVATE_KEY}}' = '-----BEGIN ' + 'RSA PRIVATE KEY-----'
}

$cases = (Get-Content (Join-Path $PSScriptRoot 'cases.json') -Raw | ConvertFrom-Json).cases
$guardVars = @('CLAUDE_GUARD_OVERRIDE', 'CLAUDE_LOOP_MODE')
$OutputEncoding = New-Object System.Text.UTF8Encoding $false
$results = @()

foreach ($c in $cases) {
    if ($c.rawInput) {
        $payload = [string]$c.rawInput
    } else {
        $payload = $c.input | ConvertTo-Json -Depth 10 -Compress
        # ConvertTo-Json escapes backslashes, so substitute the escaped form for ROOT_BS.
        $payload = $payload.Replace('{{ROOT_BS}}', ($root -replace '\\', '\\'))
        $payload = $payload.Replace('{{ROOT}}', $rootFwd)
        foreach ($k in $fixtures.Keys) { $payload = $payload.Replace($k, $fixtures[$k]) }
    }

    # Clean, per-case environment.
    $saved = @{}
    foreach ($v in $guardVars + @('CLAUDE_PROJECT_DIR')) { $saved[$v] = [Environment]::GetEnvironmentVariable($v) }
    foreach ($v in $guardVars) { [Environment]::SetEnvironmentVariable($v, $null) }
    [Environment]::SetEnvironmentVariable('CLAUDE_PROJECT_DIR', $root)
    if ($c.env) {
        foreach ($p in $c.env.PSObject.Properties) { [Environment]::SetEnvironmentVariable($p.Name, [string]$p.Value) }
    }

    try {
        # Run the hook exactly as Claude Code would: JSON on stdin, read exit code + stderr.
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = 'powershell.exe'
        $psi.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$($hooks[$c.hook])`""
        $psi.UseShellExecute = $false
        $psi.RedirectStandardInput = $true
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $psi.CreateNoWindow = $true
        $proc = [System.Diagnostics.Process]::Start($psi)
        $bytes = (New-Object System.Text.UTF8Encoding $false).GetBytes($payload)
        $proc.StandardInput.BaseStream.Write($bytes, 0, $bytes.Length)
        $proc.StandardInput.Close()
        $null = $proc.StandardOutput.ReadToEnd()
        $stderr = $proc.StandardError.ReadToEnd()
        $proc.WaitForExit()
        $code = $proc.ExitCode
    } finally {
        foreach ($v in $saved.Keys) { [Environment]::SetEnvironmentVariable($v, $saved[$v]) }
    }
    if ($stderr) { $stderr = ($stderr -split "`r?`n" | Where-Object { $_ -match 'BLOCKED' } | Select-Object -First 1) }

    $actual = if ($code -eq 2) { 'block' } elseif ($code -eq 0) { 'allow' } else { "error($code)" }
    $pass = ($actual -eq $c.expect)
    $results += [pscustomobject]@{ name = $c.name; hook = $c.hook; expect = $c.expect; actual = $actual; pass = $pass; reason = [string]$stderr }

    if (-not $Json) {
        $mark = if ($pass) { 'PASS' } else { 'FAIL' }
        $color = if ($pass) { 'Green' } else { 'Red' }
        Write-Host ("[{0}] {1,-38} expect={2,-5} actual={3}" -f $mark, $c.name, $c.expect, $actual) -ForegroundColor $color
        if (-not $pass -and $stderr) { Write-Host "       $stderr" -ForegroundColor DarkGray }
    }
}

$passed = @($results | Where-Object { $_.pass }).Count
$failed = $results.Count - $passed
$summary = [pscustomobject]@{ suite = 'guardrails'; passed = $passed; failed = $failed; skipped = 0; total = $results.Count; cases = $results }

if ($Json) {
    $summary | ConvertTo-Json -Depth 5
} else {
    Write-Host ""
    Write-Host "Guardrail evals: $passed/$($results.Count) passed, $failed failed."
}
if ($failed -gt 0) { exit 1 } else { exit 0 }
