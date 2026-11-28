# PreToolUse guard for Bash / PowerShell tool calls.
# Reads the hook JSON from stdin. Exit 0 = allow, exit 2 = block (reason on stderr).
# Windows PowerShell 5.1 compatible.
# Override for a deliberate maintenance session: start Claude with CLAUDE_GUARD_OVERRIDE=1.

$ErrorActionPreference = 'Stop'

function Block-Call([string]$reason) {
    [Console]::Error.WriteLine("BLOCKED by guard-command: $reason")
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
    # Unparseable input: fail closed.
    Block-Call ("could not parse hook input: " + $_.Exception.Message)
}

if ($env:CLAUDE_GUARD_OVERRIDE -eq '1') { exit 0 }

$cmd = [string]$data.tool_input.command
if ([string]::IsNullOrWhiteSpace($cmd)) { exit 0 }

# Each rule: regex (case-insensitive) and the reason shown to Claude.
$rules = @(
    # Recursive deletes of roots, home, system or whole-tree targets
    @{ p = '\brm\s+(-[a-z]*\s+)*-[a-z]*(rf|fr)[a-z]*\s+(--no-preserve-root\s+)?("|'')?(/|~|\*|\.\.?|\$home|[a-z]:[\\/]?)("|'')?(\s|$|;|&|\|)'; r = 'recursive force delete of a root, home, parent or wildcard path' }
    @{ p = '\brm\s+.*--no-preserve-root'; r = 'rm --no-preserve-root' }
    # Delete verb + recurse flag + dangerous target, in any order.
    @{ p = '^(?=.*\b(remove-item|ri|rmdir|rd|del|erase)\b)(?=.*\s-r(ecurse)?\b)(?=.*(^|\s|"|'')([a-z]:[\\/]?("|'')?(\s|$)|\$env:(userprofile|systemroot|windir|programfiles|homedrive)\b|~[\\/]?("|'')?(\s|$)|\$home\b|[a-z]:[\\/](windows|users|program files( \(x86\))?|programdata)[\\/]?("|'')?(\s|$)))'; r = 'recursive delete of a drive root, user profile or system folder' }
    @{ p = '\b(rd|rmdir)\s+/s\b.*\b[a-z]:\\?(\s|$)'; r = 'rmdir /s on a drive root' }
    # Disk / system destruction
    @{ p = '\bformat(-volume)?\s+[a-z]:'; r = 'formatting a drive' }
    @{ p = '\b(format-volume|clear-disk|initialize-disk|diskpart|mkfs(\.\w+)?)\b'; r = 'disk formatting / partitioning tool' }
    @{ p = '\bdd\s+.*\bof=/dev/'; r = 'dd writing to a raw device' }
    @{ p = '\b(shutdown|stop-computer|restart-computer)\b'; r = 'shutting down or restarting the machine' }
    @{ p = '\breg(\.exe)?\s+delete\s+hklm'; r = 'deleting machine-wide registry keys' }
    @{ p = '\bremove-item\b.*hklm:'; r = 'deleting machine-wide registry keys' }
    @{ p = ':\(\)\s*\{\s*:\|:&\s*\};:'; r = 'fork bomb' }
    # Git history destruction / hook bypass
    @{ p = '\bgit\s+push\b.*(\s--force(?!-with-lease)\b|\s-f(\s|$)|\s\+\w)'; r = 'git force push (use --force-with-lease after asking the user)' }
    @{ p = '\bgit\s+reset\s+--hard\b'; r = 'git reset --hard discards work; ask the user first' }
    @{ p = '\bgit\s+clean\s+-[a-z]*f'; r = 'git clean -f deletes untracked files; ask the user first' }
    @{ p = '\bgit\s+(commit|push|merge|rebase)\b.*--no-verify'; r = 'skipping git hooks with --no-verify' }
    @{ p = '\bgit\s+branch\s+-D\s+(main|master|develop)\b'; r = 'deleting a primary branch' }
    # Download-and-execute
    @{ p = '\b(curl|wget)\b[^|]*\|\s*(sudo\s+)?(ba|z|da)?sh\b'; r = 'piping a download into a shell' }
    @{ p = '\b(iwr|irm|invoke-webrequest|invoke-restmethod|curl|wget)\b[^|]*\|\s*(iex|invoke-expression)\b'; r = 'piping a download into Invoke-Expression' }
    @{ p = '\b(iex|invoke-expression)\b.*\b(downloadstring|iwr|irm|invoke-webrequest|invoke-restmethod|net\.webclient)\b'; r = 'executing downloaded code' }
    @{ p = '\bset-executionpolicy\s+(unrestricted|bypass)\b.*-scope\s+(localmachine|currentuser)'; r = 'permanently lowering the PowerShell execution policy' }
    # Secrets: reading or sending
    @{ p = '\b(cat|type|gc|get-content|more|less|head|tail|bat|nl|strings|select-string|sls|findstr|grep)\b[^|;&]*(^|[\s\\/"''])\.env(\.(?!example\b)[\w.-]+)?("|'')?(\s|$|;|&|\|)'; r = 'reading a .env secrets file' }
    @{ p = '\b(cat|type|gc|get-content|copy-item|cp|scp)\b[^|;&]*(id_rsa|id_ed25519|\.ssh[\\/]|\.aws[\\/]credentials|\.npmrc|\.pypirc|\.git-credentials)'; r = 'reading private keys or credential files' }
    @{ p = '\b(curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod|nc|ncat|scp|rsync|ftp)\b.*(\.env\b(?!\.example)|id_rsa|id_ed25519|\.ssh[\\/]|\.aws[\\/]credentials|\.git-credentials)'; r = 'sending secrets or keys over the network' }
    @{ p = '\b(curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod)\b.*\$env:\w*(key|token|secret|password)\w*'; r = 'sending a secret environment variable over the network' }
    @{ p = '\b(printenv|env)\s*(\||$|>)|\bget-childitem\s+env:\s*(\||$|>)|\bgci\s+env:\s*(\||$|>)|\bls\s+env:\s*(\||$|>)'; r = 'dumping all environment variables (may contain secrets)' }
    # Tampering with the guardrails themselves
    @{ p = '(set-content|add-content|out-file|clear-content|remove-item|rm|del|erase|move-item|mv|copy-item|cp|ren|rename-item|new-item|sed\s+-i|>>?)\s*[^|;&]*\.claude[\\/](settings(\.local)?\.json|hooks)'; r = 'modifying guardrail config or hooks from the shell' }
    # Publishing / deploying without approval
    @{ p = '\b(npm|pnpm|yarn)\s+publish\b|\btwine\s+upload\b|\bcargo\s+publish\b|\bgh\s+release\s+create\b'; r = 'publishing a package/release requires explicit user approval' }
)

foreach ($rule in $rules) {
    if ([regex]::IsMatch($cmd, $rule.p, 'IgnoreCase')) {
        Block-Call $rule.r
    }
}

exit 0
