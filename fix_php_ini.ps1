# ============================================================
#  fix_php_ini.ps1
#  Enables openssl, pdo_pgsql and curl in your php.ini
#  Run in PowerShell as Administrator (or normal user works too)
# ============================================================

Write-Host ""
Write-Host "=== PHP Extension Fixer ===" -ForegroundColor Cyan
Write-Host ""

# Find php.ini location
$phpIni = php -r "echo php_ini_loaded_file();" 2>$null
if (-not $phpIni) {
    # Fallback: find php.exe and look next to it
    $phpExe = (Get-Command php -ErrorAction SilentlyContinue).Source
    if ($phpExe) {
        $phpDir = Split-Path $phpExe
        $phpIni = Join-Path $phpDir "php.ini"
    }
}

if (-not $phpIni -or -not (Test-Path $phpIni)) {
    Write-Host "ERROR: Cannot find php.ini" -ForegroundColor Red
    Write-Host "Run: php --ini" -ForegroundColor Yellow
    Write-Host "Then open the file shown and uncomment these three lines:" -ForegroundColor Yellow
    Write-Host "  extension=openssl"
    Write-Host "  extension=pdo_pgsql"
    Write-Host "  extension=curl"
    exit 1
}

Write-Host "Found php.ini at: $phpIni" -ForegroundColor Green
Write-Host ""

# Backup
$backup = $phpIni + ".backup"
Copy-Item $phpIni $backup -Force
Write-Host "Backup saved to: $backup" -ForegroundColor Gray

# Read content
$content = Get-Content $phpIni -Raw

# Extensions to enable
$extensions = @("openssl", "pdo_pgsql", "curl", "pdo_sqlite", "mbstring")

$changed = @()
foreach ($ext in $extensions) {
    # Match ;extension=ext or ; extension=ext (with spaces)
    $pattern = "(?m)^;?\s*extension\s*=\s*$ext\b"
    if ($content -match $pattern) {
        $before = $content
        $content = $content -replace $pattern, "extension=$ext"
        if ($content -ne $before) {
            $changed += $ext
        }
    }
}

# Write back
Set-Content $phpIni $content -NoNewline -Encoding UTF8

Write-Host "Extensions enabled:" -ForegroundColor Green
foreach ($ext in $changed) {
    Write-Host "  + $ext" -ForegroundColor Green
}

if ($changed.Count -eq 0) {
    Write-Host "  (none changed — may already be enabled or use different format)" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Try manually opening: $phpIni" -ForegroundColor Yellow
    Write-Host "Search for 'openssl' and remove the ; at the start of the line" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Verifying..." -ForegroundColor Cyan
$verify = php -r "echo extension_loaded('openssl') ? 'openssl: OK' : 'openssl: STILL MISSING';" 2>$null
Write-Host $verify

$verify2 = php -r "echo extension_loaded('pdo_pgsql') ? 'pdo_pgsql: OK' : 'pdo_pgsql: STILL MISSING';" 2>$null
Write-Host $verify2

Write-Host ""
Write-Host "DONE. Now restart your PHP server:" -ForegroundColor Cyan
Write-Host "  Ctrl+C in Terminal 1, then re-run:" -ForegroundColor White
Write-Host "  php -S 127.0.0.1:8000 router.php" -ForegroundColor Green
Write-Host ""
