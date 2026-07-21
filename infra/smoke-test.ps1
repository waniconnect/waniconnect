# Smoke test for WaniConnect Docker stack (run from infra/)
param(
  [string]$BaseUrl = "http://localhost"
)

$ErrorActionPreference = "Stop"

Write-Host "==> Health: $BaseUrl/health"
$health = Invoke-RestMethod -Uri "$BaseUrl/health" -Method Get
if ($health.status -ne "ok") { throw "Health check failed" }
Write-Host "OK"

Write-Host "==> Landing page: $BaseUrl/"
$r = Invoke-WebRequest -Uri "$BaseUrl/" -UseBasicParsing
if ($r.StatusCode -ne 200) { throw "Landing page returned $($r.StatusCode)" }
Write-Host "OK (HTTP $($r.StatusCode))"

Write-Host "==> API: $BaseUrl/api/auth/login"
try {
  Invoke-WebRequest -Uri "$BaseUrl/api/auth/login" -Method Post `
    -ContentType "application/json" `
    -Body '{"email":"nope@example.com","password":"wrong"}' `
    -UseBasicParsing | Out-Null
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  if ($code -notin 400, 401, 404) { throw "Unexpected API status $code" }
}
Write-Host "OK"

Write-Host "==> PWA manifest: $BaseUrl/manifest.json"
$m = Invoke-WebRequest -Uri "$BaseUrl/manifest.json" -UseBasicParsing
if ($m.StatusCode -ne 200) { throw "Manifest returned $($m.StatusCode)" }
Write-Host "OK"

Write-Host "All smoke checks passed."
