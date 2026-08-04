# WaniConnect — LAN Development Startup (HTTPS for PWA)
# Run: powershell -ExecutionPolicy Bypass -File start-lan.ps1

$ErrorActionPreference = "Stop"

# ─── Detect LAN IP ──────────────────────────────────────────────────────────────

# Prefer real Wi-Fi/Ethernet DHCP. Skip Mobile Hotspot / ICS (often 192.168.137.1
# on "Local Area Connection*") — that IP is unreachable from phones on home Wi-Fi.
function Get-PreferredLanIp {
  $candidates = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object {
      $_.IPAddress -ne '127.0.0.1' -and
      $_.IPAddress -notmatch '^169\.254\.' -and
      $_.IPAddress -notmatch '^192\.168\.137\.' -and
      $_.InterfaceAlias -notmatch 'Loopback|Local Area Connection\*'
    }

  $dhcp = $candidates | Where-Object {
    $_.PrefixOrigin -eq 'Dhcp' -and $_.InterfaceAlias -match 'Wi-?Fi|Wireless|Ethernet'
  } | Select-Object -First 1
  if ($dhcp) { return $dhcp.IPAddress }

  $anyDhcp = $candidates | Where-Object { $_.PrefixOrigin -eq 'Dhcp' } | Select-Object -First 1
  if ($anyDhcp) { return $anyDhcp.IPAddress }

  return ($candidates | Select-Object -First 1).IPAddress
}

$lanIp = Get-PreferredLanIp

if (-not $lanIp) { $lanIp = "localhost" }

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  WaniConnect — LAN Development Server" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  LAN IP: $lanIp" -ForegroundColor Yellow
Write-Host ""

# ─── Ensure correct Node version ────────────────────────────────────────────────

$nvmList = nvm list 2>&1 | Out-String
$versions = [regex]::Matches($nvmList, '(\d+\.\d+\.\d+)') | ForEach-Object { $_.Groups[1].Value }
$latest = $versions | Sort-Object { [Version]$_ } -Descending | Select-Object -First 1

if ($latest) {
  Write-Host "  Using Node.js v$latest" -ForegroundColor Green
  nvm use $latest 2>&1 | Out-Null
} else {
  Write-Host "  Using default Node.js" -ForegroundColor Yellow
}

# ─── Start Backend ──────────────────────────────────────────────────────────────

Write-Host ""
Write-Host "  Starting backend (port 4000)..." -ForegroundColor Magenta

Start-Process powershell -ArgumentList @(
  "-NoExit", "-Command",
  "cd '$PSScriptRoot\backend'; `$env:NODE_ENV='development'; npm run start:dev"
)

# ─── Start Frontend with HTTPS ──────────────────────────────────────────────────

Write-Host "  Starting frontend with HTTPS (port 3000)..." -ForegroundColor Magenta
Write-Host ""

Start-Process powershell -ArgumentList @(
  "-NoExit", "-Command",
  "cd '$PSScriptRoot'; `$env:HTTPS='true'; `$env:HOST='0.0.0.0'; `$env:PORT='3000'; npm start"
)

# ─── Print access URLs ──────────────────────────────────────────────────────────

Start-Sleep -Seconds 3
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Access URLs:" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Frontend (local):  https://localhost:3000" -ForegroundColor Green
Write-Host "  Frontend (LAN):   https://${lanIp}:3000" -ForegroundColor Green
Write-Host "  Backend (local):   http://localhost:4000" -ForegroundColor Green
Write-Host "  Backend (LAN):     http://${lanIp}:4000" -ForegroundColor Green
Write-Host ""
Write-Host "  IMPORTANT for phone testing:" -ForegroundColor Yellow
Write-Host "  1. Open https://${lanIp}:3000 on your phone" -ForegroundColor White
Write-Host "  2. Chrome will show a security warning" -ForegroundColor White
Write-Host "     (because it's a self-signed certificate)" -ForegroundColor White
Write-Host "  3. Tap 'Advanced' -> 'Proceed to site'" -ForegroundColor White
Write-Host "  4. Now the PWA install prompt will work!" -ForegroundColor White
Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
