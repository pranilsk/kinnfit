# KinnFit static release-consistency gate (no Node/Java needed).
# Exit 0 = all checks pass. Exit 1 = at least one check failed. Warnings never fail the gate.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File tools/check-kinnfit.ps1 [-Src src]
param([string]$Src = 'src')

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$dir = if ([IO.Path]::IsPathRooted($Src)) { $Src } else { Join-Path $root $Src }
$fails = 0; $warns = 0

function Pass([string]$m) { Write-Host "[PASS] $m" }
function Fail([string]$m) { Write-Host "[FAIL] $m"; $script:fails++ }
function Warn([string]$m) { Write-Host "[WARN] $m"; $script:warns++ }
function Read-Src([string]$name) {
    $p = Join-Path $dir $name
    if (-not (Test-Path $p)) { Fail "$name is missing"; return '' }
    return [IO.File]::ReadAllText($p)
}

$app = Read-Src 'app.js'; $sw = Read-Src 'sw.js'; $idx = Read-Src 'index.html'
$cfg = Read-Src 'config.js'; $rules = Read-Src 'firestore.rules'; $hdr = Read-Src '_headers'

# 1. One version everywhere: app.js VERSION, sw.js VERSION, every ?v= in index.html and sw.js SHELL.
#    Pre-release versions such as 4.0.0-alpha.1 are accepted (the pattern used to allow digits and dots only).
$appVer = ([regex]"const VERSION = '([0-9][0-9A-Za-z.\-]*)'").Match($app).Groups[1].Value
$swVer = ([regex]"const VERSION = 'kinnfit-v([0-9][0-9A-Za-z.\-]*)'").Match($sw).Groups[1].Value
if (-not $appVer) { Fail 'app.js has no VERSION constant' }
elseif ($appVer -ne $swVer) { Fail "Version mismatch: app.js $appVer vs sw.js $swVer (bump both)" }
else { Pass "app.js and sw.js both at $appVer" }
$bad = @()
foreach ($m in ([regex]'\?v=([0-9][0-9A-Za-z.\-]*)').Matches($idx + $sw)) { if ($m.Groups[1].Value -ne $appVer) { $bad += $m.Value } }
if ($bad.Count) { Fail ("Stale cache-busters: " + (($bad | Select-Object -Unique) -join ', ')) } else { Pass 'All ?v= cache-busters match' }

# 2. Every file the service worker pre-caches exists.
$shell = ([regex]"const SHELL = \[([^\]]*)\]").Match($sw).Groups[1].Value
$missing = @()
foreach ($m in ([regex]"'([^']+)'").Matches($shell)) {
    $f = ($m.Groups[1].Value -split '\?')[0]
    if ($f -eq './') { continue }
    if (-not (Test-Path (Join-Path $dir $f))) { $missing += $f }
}
if ($missing.Count) { Fail ("sw.js SHELL lists missing files: " + ($missing -join ', ')) } else { Pass 'Every sw.js SHELL file exists' }

# 2b. Every module under src/ui4 and src/ui6 is pre-cached, so the app still opens offline.
foreach ($mod in 'ui4', 'ui6') {
    $ui4 = Join-Path $dir $mod
    if (-not (Test-Path $ui4)) { continue }
    $unc = @()
    foreach ($f in (Get-ChildItem $ui4 -Recurse -Filter *.js)) {
        $rel = $f.FullName.Substring($dir.Length + 1).Replace('\', '/')
        if ($sw -notmatch [regex]::Escape("'$rel'")) { $unc += $rel }
    }
    if ($unc.Count) { Fail ("sw.js SHELL is missing $mod files: " + ($unc -join ', ')) } else { Pass "Every src/$mod module is in sw.js SHELL" }
}
# 3. Admin email in firestore.rules matches config.js admins.
$ruleAdmin = ([regex]"isAdmin\(\)[^}]*email == '([^']+)'").Match($rules).Groups[1].Value
$cfgAdmins = ([regex]"admins:\s*\[([^\]]*)\]").Match($cfg).Groups[1].Value
if (-not $ruleAdmin) { Fail 'firestore.rules has no isAdmin() email' }
elseif ($cfgAdmins -notmatch [regex]::Escape($ruleAdmin)) { Fail 'Admin email in firestore.rules is not in config.js admins' }
else { Pass 'Owner-dashboard admin matches in rules and config' }

# 4. CSP allows the push Worker origin from config.js.
$push = ([regex]'pushUrl:\s*"(https://[^"/]+)').Match($cfg).Groups[1].Value
if ($push -and ($hdr -notmatch [regex]::Escape($push))) { Fail "_headers CSP connect-src does not allow $push" }
elseif ($push) { Pass "CSP allows push origin $push" }

# 5. Security headers present.
foreach ($h in 'Content-Security-Policy', 'X-Frame-Options', 'X-Content-Type-Options', "frame-ancestors 'none'", "object-src 'none'") {
    if ($hdr -notmatch [regex]::Escape($h)) { Fail "_headers is missing $h" }
}
if ($hdr -match '/sw\.js\s+Cache-Control: no-cache') { Pass 'Security headers present; sw.js not cached' } else { Fail '_headers must serve /sw.js with Cache-Control: no-cache' }

# 6. Firestore rules: default deny stays, server-side 18+ check stays.
if ($rules -match 'allow (read|write)[^;]*:\s*if true') { Fail "firestore.rules contains 'if true'" } else { Pass "No 'allow ... if true' in rules" }
if ($rules -notmatch '18') { Fail 'firestore.rules lost the server-side 18+ check' }

# 7. No leftover debugging in shipped JS.
foreach ($f in 'app.js', 'sw.js') {
    $t = Read-Src $f
    if ($t -match '(^|[;\s])debugger\s*;') { Fail "$f contains a debugger statement" }
}

# 9. D-19: the toast sits above every sheet, camera, scanner and lock layer.
$css = ((Read-Src 'style.css') + (Read-Src 'mono.css') + (Read-Src 'lap.css'))
$toastZ = 0; $topZ = 0
foreach ($m in ([regex]'([^{}]+)\{([^{}]*)\}').Matches($css)) {
    $z = [regex]::Match($m.Groups[2].Value, 'z-index:\s*(\d+)')
    if (-not $z.Success) { continue }
    $n = [int64]$z.Groups[1].Value; $sel = $m.Groups[1].Value
    if ($sel -match '#toast\s*>\s*\.k-toast' -and $sel -match '#toast\s*>\s*\.toast') { if ($n -gt $toastZ) { $toastZ = $n } }
    elseif ($sel -notmatch 'pinchcopy|kf-busy|kf-rotate|k-toast|\.toast|kf-toast') { if ($n -gt $topZ) { $topZ = $n } }
}
if ($toastZ -gt $topZ) { Pass "Toast z-index $toastZ is above every layer ($topZ)" } else { Fail "Toast z-index $toastZ must be above the highest layer ($topZ): add '#toast>.k-toast' z-index in style.css" }

# 10. D-32: every legal page carries a readable date, and TERMS_VERSION is a well-formed date. A page newer than TERMS_VERSION is only a
#     warning: whether to bump it (everyone accepts again) is the owner's call (Q1), so it never fails the gate.
$months = @{ January=1; February=2; March=3; April=4; May=5; June=6; July=7; August=8; September=9; October=10; November=11; December=12 }
$tv = ([regex]"const TERMS_VERSION = '(\d{4}-\d{2}-\d{2})'").Match($app).Groups[1].Value
$newest = ''; $newestAt = ''; $undated = @()
foreach ($f in 'privacy.html', 'terms.html', 'guidelines.html') {
    $t = Read-Src $f
    $para = [regex]::Match($t, 'Last updated[^<]*(<[^>]+>[^<]*)*').Value
    if ($f -ne 'privacy.html') { $para = $para + ' ' + ([regex]'legalUpdated:\s*"([^"]*)"').Match($cfg).Groups[1].Value }
    $found = $false
    foreach ($m in ([regex]'(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})').Matches($para)) {
        $found = $true
        $iso = '{0}-{1:00}-{2:00}' -f $m.Groups[3].Value, $months[$m.Groups[2].Value], [int]$m.Groups[1].Value
        if ($iso -gt $newest) { $newest = $iso; $newestAt = $f }
    }
    if (-not $found) { $undated += $f }
}
if (-not $tv) { Fail 'app.js has no well-formed TERMS_VERSION (YYYY-MM-DD)' }
elseif ($undated.Count) { Fail ("Legal page without a readable date: " + ($undated -join ', ')) }
else {
    Pass "Legal pages are dated (newest $newest); TERMS_VERSION ${tv}"
    if ($newest -gt $tv) { Warn "Legal page $newestAt ($newest) is newer than TERMS_VERSION ${tv} - owner decision Q1 (bump = everyone accepts again)" }
}

# 11. D-48: small controls (shorter than 44 px) keep the invisible 44 px ring. The list below is the set that was missed before.
$ringSel = ''
foreach ($m in ([regex]'([^{}@]+)\{([^{}]*)\}').Matches($css)) { if ($m.Groups[1].Value -match '::after' -and $m.Groups[2].Value -match 'top:min\(-2px') { $ringSel += $m.Groups[1].Value + ',' } }
$noRing = @()
foreach ($c in '.kf-psum-btn', '.kcr-seeall', '.kcr-morelink', '.kcr-nudgebtn', '.kf-btn-s', '.kl-seeall', '.kl-filter', '.kcr-backlink', '.kf-markread', '.kf-cmtreply', '.kf-coveredit', '.kf-streakc-more') {
    if ($ringSel -notmatch ([regex]::Escape($c) + '(?![\w-])')) { $noRing += $c }
}
if ($noRing.Count) { Fail ("Small controls without the 44 px touch ring: " + ($noRing -join ', ')) } else { Pass 'Small controls keep the 44 px touch ring' }

# 8. Warnings only.
if ($cfg -match 'appCheckKey:\s*""') { Warn 'App Check key is empty in config.js (bots can use your Firestore quota)' }

Write-Host ("Result: {0} failed, {1} warnings" -f $fails, $warns)
if ($fails) { exit 1 } else { exit 0 }
