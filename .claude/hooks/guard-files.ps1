# PreToolUse guard for Read / Edit / Write / MultiEdit / NotebookEdit.
# Reads the hook JSON from stdin. Exit 0 = allow, exit 2 = block (reason on stderr).
# Windows PowerShell 5.1 compatible.
#
# Always protected : .env files (read or write), guardrail config and hooks (write).
# Loop protected   : loop.protectedPaths from project.config.json (write) when
#                    CLAUDE_LOOP_MODE=1 or the caller is the bug-fixer subagent.
# Content checks   : new test-skipping / lint-disabling markers, hard-coded secrets.
# Override for a deliberate maintenance session: start Claude with CLAUDE_GUARD_OVERRIDE=1.

$ErrorActionPreference = 'Stop'

function Block-Call([string]$reason) {
    [Console]::Error.WriteLine("BLOCKED by guard-files: $reason")
    exit 2
}

try {
    $stdin = [Console]::OpenStandardInput()
    $ms = New-Object System.IO.MemoryStream
    $stdin.CopyTo($ms)
    # Decode as UTF-8 regardless of console code page; drop any BOM.
    $raw = [System.Text.Encoding]::UTF8.GetString($ms.ToArray()).TrimStart([char]0xFEFF).Trim()
    $data = $raw | ConvertFrom-Json
} catch {
    Block-Call ("could not parse hook input: " + $_.Exception.Message)
}

if ($env:CLAUDE_GUARD_OVERRIDE -eq '1') { exit 0 }

$tool  = [string]$data.tool_name
$ti = $data.tool_input
$path  = [string]$ti.file_path
if ([string]::IsNullOrWhiteSpace($path)) { $path = [string]$ti.notebook_path }
if ([string]::IsNullOrWhiteSpace($path)) { $path = [string]$ti.path }
if ([string]::IsNullOrWhiteSpace($path)) { exit 0 }

# Normalise to a forward-slash path relative to the project root when inside it.
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path.TrimEnd('\') -replace '\\', '/'
$norm = $path -replace '\\', '/'
if ($env:CLAUDE_PROJECT_DIR) { $root = ($env:CLAUDE_PROJECT_DIR.TrimEnd('\', '/')) -replace '\\', '/' }
$rel = $norm
if ($norm.StartsWith($root + '/', [StringComparison]::OrdinalIgnoreCase)) {
    $rel = $norm.Substring($root.Length + 1)
}
$rel = $rel -replace '^\./', ''
$name = [System.IO.Path]::GetFileName($norm)

# 1. Secrets files: never read or write, except the committed template.
if ($name -match '^\.env(\..+)?$' -and $name -notmatch '^\.env\.(example|sample|template)$') {
    Block-Call "access to secrets file '$name' (use .env.example for documentation)"
}
if ($norm -match '(^|/)\.ssh/|(^|/)id_(rsa|ed25519|ecdsa)(\.pub)?$|(^|/)\.aws/credentials$|(^|/)\.git-credentials$') {
    Block-Call "access to private keys or credential files"
}

$isWrite = $tool -in @('Edit', 'Write', 'MultiEdit', 'NotebookEdit')
if (-not $isWrite) { exit 0 }

# 2. Guardrails are always write-protected.
$always = @('.claude/hooks/', '.claude/settings.json', '.claude/settings.local.json')
foreach ($p in $always) {
    if ($rel.StartsWith($p, [StringComparison]::OrdinalIgnoreCase) -or $rel -ieq $p.TrimEnd('/')) {
        Block-Call "'$rel' is a guardrail file; ask the user to change it"
    }
}

# 3. Loop-protected paths (gates, evals) while the bug-fix loop or bug-fixer is running.
$agentType = [string]$data.agent_type
$loopMode = ($env:CLAUDE_LOOP_MODE -eq '1') -or ($agentType -ieq 'bug-fixer')
if ($loopMode) {
    $protected = @('evals/', 'project.config.json')
    $cfgPath = Join-Path $root 'project.config.json'
    if (Test-Path $cfgPath) {
        try {
            $cfg = Get-Content $cfgPath -Raw | ConvertFrom-Json
            if ($cfg.loop.protectedPaths) { $protected = @($cfg.loop.protectedPaths) }
        } catch { }
    }
    foreach ($p in $protected) {
        if ($rel.StartsWith($p, [StringComparison]::OrdinalIgnoreCase) -or $rel -ieq $p.TrimEnd('/')) {
            Block-Call "'$rel' is protected during bug fixing (never change gates or evals to get green)"
        }
    }
}

# 4. Content checks on the text being added.
$newText = @()
$oldText = @()
if ($null -ne $ti.content)    { $newText += [string]$ti.content }
if ($null -ne $ti.new_string) { $newText += [string]$ti.new_string }
if ($null -ne $ti.old_string) { $oldText += [string]$ti.old_string }
if ($null -ne $ti.new_source) { $newText += [string]$ti.new_source }
if ($ti.edits) {
    foreach ($e in $ti.edits) {
        $newText += [string]$e.new_string
        $oldText += [string]$e.old_string
    }
}
$added = ($newText -join "`n")
$removed = ($oldText -join "`n")
if ($tool -eq 'Write' -and (Test-Path -LiteralPath $path)) { try { $removed += "`n" + [IO.File]::ReadAllText($path) } catch { } }
if ([string]::IsNullOrEmpty($added)) { exit 0 }

$isDoc = $name -match '\.(md|mdx|txt|rst)$'
$isGuardFixture = $rel -match '^evals/guardrails/'

# 4a. Hard-coded secrets (checked everywhere except guardrail fixtures).
if (-not $isGuardFixture) {
    $secretRules = @(
        @{ p = 'AKIA[0-9A-Z]{16}'; r = 'AWS access key' }
        @{ p = '-----BEGIN ([A-Z]+ )?PRIVATE KEY-----'; r = 'private key' }
        @{ p = '\bsk-(ant-|proj-|live_)?[A-Za-z0-9_-]{20,}'; r = 'API secret key' }
        @{ p = '\bgh[pousr]_[A-Za-z0-9]{36,}'; r = 'GitHub token' }
        @{ p = '\bxox[abprs]-[A-Za-z0-9-]{10,}'; r = 'Slack token' }
        @{ p = '\bAIza[0-9A-Za-z_-]{35}'; r = 'Google API key' }
    )
    foreach ($s in $secretRules) {
        if ([regex]::IsMatch($added, $s.p)) {
            Block-Call "hard-coded secret detected ($($s.r)); read it from an environment variable instead"
        }
    }
}

# 4b. New test-skipping / gate-weakening markers (code files only).
if (-not $isDoc -and -not $isGuardFixture) {
    $skipRules = @(
        @{ p = '\b(it|test|describe|context|suite)\.(skip|only|todo)\s*\('; r = '.skip/.only on a test' }
        @{ p = '(^|[^\w.])x(it|describe|test)\s*\('; r = 'xit/xdescribe disables a test' }
        @{ p = '(^|[^\w.])f(it|describe)\s*\('; r = 'fit/fdescribe focuses a test' }
        @{ p = '@pytest\.mark\.(skip|xfail)\b|\bpytest\.skip\s*\(|@unittest\.(skip|expectedFailure)\b'; r = 'skipping a Python test' }
        @{ p = '@(Disabled|Ignore)\b'; r = 'disabling a JVM test' }
        @{ p = '\bt\.Skip(Now|f)?\s*\('; r = 'skipping a Go test' }
        @{ p = '#\[ignore\]'; r = 'ignoring a Rust test' }
        @{ p = 'skip\s*:\s*true'; r = 'skip: true on a test' }
        @{ p = '/\*\s*eslint-disable\s*\*/|^\s*//\s*eslint-disable\s*$'; r = 'file-wide eslint-disable' }
        @{ p = '@ts-nocheck'; r = '@ts-nocheck disables type checking' }
    )
    foreach ($s in $skipRules) {
        $opts = [System.Text.RegularExpressions.RegexOptions]::Multiline
        $inNew = [regex]::Matches($added, $s.p, $opts).Count
        $inOld = [regex]::Matches($removed, $s.p, $opts).Count
        if ($inNew -gt $inOld) {
            Block-Call "adds $($s.r). Fix the code or report the test as wrong instead of weakening the gate"
        }
    }
}

exit 0
