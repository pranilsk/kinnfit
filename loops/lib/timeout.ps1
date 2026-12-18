# Shared time-limit helper for the loop scripts. Windows PowerShell 5.1 compatible.
# Dot-source it:  . (Join-Path $PSScriptRoot 'lib\timeout.ps1')
#
# Invoke-WithTimeout runs one command line through cmd.exe and waits at most -Seconds.
# If the time runs out it kills the command and everything it started (taskkill /T),
# so a hung emulator, browser or CLI can never hold a loop forever.
# Returns: code (exit code, 124 on timeout), out (stdout+stderr lines), timedOut, seconds.

function Get-LoopLimits {
    param([string]$Root)
    $d = [pscustomobject]@{ gateTimeoutSec = 900; iterationTimeoutMin = 30; totalBudgetMin = 120 }
    try {
        $cfg = Get-Content (Join-Path $Root 'project.config.json') -Raw | ConvertFrom-Json
        foreach ($k in 'gateTimeoutSec', 'iterationTimeoutMin', 'totalBudgetMin') {
            $v = $cfg.loop.$k
            if ($v -and [int]$v -gt 0) { $d.$k = [int]$v }
        }
    } catch { }
    return $d
}

function Invoke-WithTimeout {
    param(
        [Parameter(Mandatory = $true)][string]$Command,
        [Parameter(Mandatory = $true)][int]$Seconds,
        [string]$WorkDir = (Get-Location).Path,
        [string]$StdinFile = ''
    )
    $outFile = [IO.Path]::GetTempFileName()
    $errFile = [IO.Path]::GetTempFileName()
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $sp = @{
        FilePath               = 'cmd.exe'
        ArgumentList           = @('/d', '/s', '/c', "`"$Command`"")
        WorkingDirectory       = $WorkDir
        RedirectStandardOutput = $outFile
        RedirectStandardError  = $errFile
        NoNewWindow            = $true
        PassThru               = $true
    }
    if ($StdinFile) { $sp.RedirectStandardInput = $StdinFile }
    $p = Start-Process @sp
    $null = $p.Handle   # keeps the exit code readable after the process ends
    $timedOut = -not $p.WaitForExit([int64]$Seconds * 1000)
    if ($timedOut) {
        # Kill only the tree this call started.
        # Through cmd so taskkill's "could not be terminated" warnings never become PowerShell errors.
        try { $null = & cmd.exe /d /c "taskkill /PID $($p.Id) /T /F >nul 2>&1" } catch { }
        try { Stop-Process -Id $p.Id -Force -ErrorAction Stop } catch { }
        try { $p.WaitForExit(10000) | Out-Null } catch { }
        $code = 124
    } else {
        $p.WaitForExit()
        $code = $p.ExitCode
        if ($null -eq $code) { $code = 1 }
    }
    $sw.Stop()
    $out = @()
    foreach ($f in $outFile, $errFile) {
        if (Test-Path $f) { $out += @(Get-Content $f -ErrorAction SilentlyContinue); Remove-Item $f -Force -ErrorAction SilentlyContinue }
    }
    if ($timedOut) { $out += "TIMED OUT after $Seconds s: $Command" }
    return [pscustomobject]@{ code = $code; out = $out; timedOut = $timedOut; seconds = [math]::Round($sw.Elapsed.TotalSeconds, 1) }
}
