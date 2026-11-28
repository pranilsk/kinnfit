# One-time PC setup for the KinnFit Claude workspace. Run it in a terminal you can see:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/setup-kinnfit.ps1
# winget asks you to accept each package's terms, and Windows may ask for admin approval. Answer those yourself.
param([switch]$SkipInstalls, [switch]$SkipLogin)

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $root

function Update-SessionPath {
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
function Test-Tool([string]$name) { [bool](Get-Command $name -ErrorAction SilentlyContinue | Where-Object { $_.Source -notmatch 'WindowsApps' }) }

if (-not $SkipInstalls) {
    $pkgs = @(
        @{ tool = 'node';   id = 'OpenJS.NodeJS.LTS';     why = 'Firebase + Playwright connectors, rules tests' },
        @{ tool = 'java';   id = 'Microsoft.OpenJDK.21';  why = 'Firestore emulator for rules tests' },
        @{ tool = 'python'; id = 'Python.Python.3.12';    why = 'local preview server on port 5173' },
        @{ tool = 'git';    id = 'Git.Git';               why = 'Git Bash shell that Claude Code uses on Windows (no repository is created)' }
    )
    foreach ($p in $pkgs) {
        Update-SessionPath
        if (Test-Tool $p.tool) { Write-Host "[OK]   $($p.tool) already installed" -ForegroundColor Green; continue }
        Write-Host "[GET]  $($p.id)  ($($p.why))" -ForegroundColor Cyan
        winget install --id $p.id -e --source winget
    }
    Update-SessionPath
}

Write-Host "`n== Versions ==" -ForegroundColor Cyan
foreach ($t in 'node', 'npm', 'java', 'python', 'git') {
    if (Test-Tool $t) { $v = & $t --version 2>&1 | Select-Object -First 1; Write-Host ("{0,-7} {1}" -f $t, $v) } else { Write-Host ("{0,-7} MISSING" -f $t) -ForegroundColor Yellow }
}

if (Test-Tool 'npm') {
    Write-Host "`n== Dev tools (npm install) ==" -ForegroundColor Cyan
    npm install --no-fund --no-audit
    Write-Host "`n== Pre-fetching the Playwright connector ==" -ForegroundColor Cyan
    npx -y @playwright/mcp@latest --version
}

if (-not $SkipLogin -and (Test-Tool 'npx')) {
    Write-Host "`n== Firebase sign-in (opens your browser; sign in with the KinnFit owner Google account) ==" -ForegroundColor Cyan
    npx firebase login
}

Write-Host "`nSetup finished. Restart Claude (or start a new session) so the connectors in .mcp.json load." -ForegroundColor Green
