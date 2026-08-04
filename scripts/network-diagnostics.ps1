#Requires -Version 5.1
<#
.SYNOPSIS
  WaniConnect path diagnostics (home Wi-Fi vs mobile hotspot).

.USAGE
  # On Jio Fiber:
  powershell -ExecutionPolicy Bypass -File .\scripts\network-diagnostics.ps1 -OutFile diagnostics-homewifi.txt

  # On mobile hotspot:
  powershell -ExecutionPolicy Bypass -File .\scripts\network-diagnostics.ps1 -OutFile diagnostics-hotspot.txt
#>
param(
  [string]$OutFile = "diagnostics-homewifi.txt",
  [string]$HostName = "waniconnect.com",
  [string]$VpsIp = "187.127.164.38",
  [int]$TimeoutSec = 12
)

$ErrorActionPreference = "Continue"
$ProgressPreference = "SilentlyContinue"

function Section([string]$Title) {
  $line = "=" * 72
  Write-Output ""
  Write-Output $line
  Write-Output $Title
  Write-Output $line
}

function Run-Cmd([string]$Label, [scriptblock]$Block) {
  Write-Output ""
  Write-Output ("--- {0} ---" -f $Label)
  Write-Output ("started: {0:u}" -f (Get-Date).ToUniversalTime())
  try {
    & $Block 2>&1 | ForEach-Object { "$_" }
  } catch {
    Write-Output ("ERROR: {0}" -f $_.Exception.Message)
  }
  Write-Output ("ended:   {0:u}" -f (Get-Date).ToUniversalTime())
}

function Test-TcpQuick([string]$ComputerName, [int]$Port) {
  # Faster / more reliable than Test-NetConnection alone on broken paths.
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $iar = $client.BeginConnect($ComputerName, $Port, $null, $null)
    $ok = $iar.AsyncWaitHandle.WaitOne([TimeSpan]::FromSeconds($TimeoutSec))
    if (-not $ok) {
      return [pscustomobject]@{
        ComputerName = $ComputerName
        RemotePort   = $Port
        TcpTestSucceeded = $false
        Detail = "timeout after ${TimeoutSec}s"
        ElapsedMs = $sw.ElapsedMilliseconds
      }
    }
    $client.EndConnect($iar)
    return [pscustomobject]@{
      ComputerName = $ComputerName
      RemotePort   = $Port
      TcpTestSucceeded = $true
      Detail = "connected"
      ElapsedMs = $sw.ElapsedMilliseconds
    }
  } catch {
    return [pscustomobject]@{
      ComputerName = $ComputerName
      RemotePort   = $Port
      TcpTestSucceeded = $false
      Detail = $_.Exception.Message
      ElapsedMs = $sw.ElapsedMilliseconds
    }
  } finally {
    try { $client.Close() } catch {}
    $sw.Stop()
  }
}

function Test-MtuPath([string]$Target) {
  # Binary-ish search for largest payload that does not fragment (DF bit).
  # Windows ping: -f = Don't Fragment, -l = size (ICMP payload).
  $low = 1200
  $high = 1472  # typical max ICMP payload for 1500 MTU ethernet
  $best = $null
  $rows = @()

  foreach ($size in @(1472, 1464, 1452, 1400, 1300, 1280, 1200, 1000, 576)) {
    $out = & ping.exe -n 2 -f -l $size -w 2000 $Target 2>&1 | Out-String
    $ok = ($out -match "Reply from") -and ($out -notmatch "Packet needs to be fragmented") -and ($out -notmatch "Request timed out")
    $frag = $out -match "Packet needs to be fragmented"
    $rows += [pscustomobject]@{
      PayloadBytes = $size
      ApproxMTU    = $size + 28
      Ok           = [bool]$ok
      NeedsFragment = [bool]$frag
    }
    if ($ok -and (-not $best -or $size -gt $best)) { $best = $size }
  }

  $rows | Format-Table -AutoSize | Out-String
  if ($best) {
    "Largest DF-ok ICMP payload: $best bytes (~MTU $($best + 28))"
  } else {
    "No DF-ok ping reply in tested sizes (could be ICMP blocked, not only MTU)."
  }
}

function Get-TlsDetails([string]$TargetHost) {
  $result = [ordered]@{
    Host = $TargetHost
    TcpConnected = $false
    SslAuthenticated = $false
    Protocol = $null
    CipherAlgorithm = $null
    HashAlgorithm = $null
    KeyExchangeAlgorithm = $null
    RemoteCertificate = $null
    CertSubject = $null
    CertIssuer = $null
    CertNotBefore = $null
    CertNotAfter = $null
    CertThumbprint = $null
    CertErrors = $null
    Error = $null
    ElapsedMs = $null
  }

  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $iar = $tcp.BeginConnect($TargetHost, 443, $null, $null)
    if (-not $iar.AsyncWaitHandle.WaitOne([TimeSpan]::FromSeconds($TimeoutSec))) {
      $result.Error = "TCP connect timeout to ${TargetHost}:443"
      return [pscustomobject]$result
    }
    $tcp.EndConnect($iar)
    $result.TcpConnected = $true

    $certErrors = $null
    $callback = {
      param($sender, $certificate, $chain, $sslPolicyErrors)
      $script:certErrors = "$sslPolicyErrors"
      $true
    }

    $ssl = New-Object System.Net.Security.SslStream($tcp.GetStream(), $false, $callback)
    $ssl.ReadTimeout = $TimeoutSec * 1000
    $ssl.WriteTimeout = $TimeoutSec * 1000
    $ssl.AuthenticateAsClient($TargetHost)

    $result.SslAuthenticated = $ssl.IsAuthenticated
    $result.Protocol = "$($ssl.SslProtocol)"
    $result.CipherAlgorithm = "$($ssl.CipherAlgorithm)"
    $result.HashAlgorithm = "$($ssl.HashAlgorithm)"
    $result.KeyExchangeAlgorithm = "$($ssl.KeyExchangeAlgorithm)"
    $result.CertErrors = "$certErrors"

    $cert2 = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2($ssl.RemoteCertificate)
    $result.CertSubject = $cert2.Subject
    $result.CertIssuer = $cert2.Issuer
    $result.CertNotBefore = $cert2.NotBefore.ToString("u")
    $result.CertNotAfter = $cert2.NotAfter.ToString("u")
    $result.CertThumbprint = $cert2.Thumbprint
    $result.RemoteCertificate = $cert2.ToString()

    $ssl.Close()
    $tcp.Close()
  } catch {
    $result.Error = $_.Exception.Message
  } finally {
    $sw.Stop()
    $result.ElapsedMs = $sw.ElapsedMilliseconds
  }

  [pscustomobject]$result | Format-List | Out-String
}

$outPath = if ([System.IO.Path]::IsPathRooted($OutFile)) {
  $OutFile
} else {
  Join-Path (Get-Location) $OutFile
}

$transcriptStarted = $false
try {
  Start-Transcript -Path $outPath -Force | Out-Null
  $transcriptStarted = $true
} catch {
  # Fallback if transcript fails
  $null = New-Item -ItemType File -Path $outPath -Force
}

$sb = New-Object System.Text.StringBuilder
function Emit([string]$Text) {
  Write-Output $Text
  [void]$sb.AppendLine($Text)
}

Emit ("WaniConnect network diagnostics")
Emit ("OutFile: $outPath")
Emit ("Host: $HostName")
Emit ("VPS IP: $VpsIp")
Emit ("When (UTC): $((Get-Date).ToUniversalTime().ToString('u'))")
Emit ("When (local): $((Get-Date).ToString('u'))")

Section "0) Environment"
Run-Cmd "OS / PowerShell" {
  "PSVersion: $($PSVersionTable.PSVersion)"
  Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, LastBootUpTime | Format-List | Out-String
}
Run-Cmd "Active network adapters" {
  Get-NetAdapter | Where-Object Status -eq 'Up' |
    Select-Object Name, InterfaceDescription, MacAddress, LinkSpeed |
    Format-Table -AutoSize | Out-String
}
Run-Cmd "IPv4 addresses / gateways" {
  Get-NetIPConfiguration |
    Where-Object { $_.IPv4Address -and $_.NetAdapter.Status -eq 'Up' } |
    Select-Object InterfaceAlias,
      @{n='IPv4';e={$_.IPv4Address.IPAddress}},
      @{n='Gateway';e={$_.IPv4DefaultGateway.NextHop}},
      @{n='DNS';e={$_.DNSServer.ServerAddresses -join ','}} |
    Format-List | Out-String
}
Run-Cmd "Public egress IP (if reachable)" {
  try {
    (Invoke-RestMethod -Uri "https://api.ipify.org?format=json" -TimeoutSec $TimeoutSec)
  } catch {
    "ipify failed: $($_.Exception.Message)"
  }
  try {
    (Invoke-RestMethod -Uri "https://ifconfig.me/ip" -TimeoutSec $TimeoutSec)
  } catch {
    "ifconfig.me failed: $($_.Exception.Message)"
  }
}

Section "1) DNS resolution"
Run-Cmd "Resolve-DnsName $HostName" {
  Resolve-DnsName $HostName -ErrorAction Continue | Format-Table -AutoSize | Out-String
}
Run-Cmd "Resolve-DnsName $HostName -Type A/AAAA/CNAME" {
  foreach ($t in @("A","AAAA","CNAME")) {
    "TYPE $t"
    Resolve-DnsName $HostName -Type $t -ErrorAction Continue | Format-Table -AutoSize | Out-String
  }
}
Run-Cmd "nslookup $HostName" {
  & nslookup.exe $HostName 2>&1 | Out-String
}
Run-Cmd "nslookup $HostName 8.8.8.8" {
  & nslookup.exe $HostName 8.8.8.8 2>&1 | Out-String
}
Run-Cmd "nslookup $HostName 1.1.1.1" {
  & nslookup.exe $HostName 1.1.1.1 2>&1 | Out-String
}

Section "2) Connectivity (TCP)"
$targets = @(
  @{ Name = $HostName; Port = 80 },
  @{ Name = $HostName; Port = 443 },
  @{ Name = $VpsIp; Port = 22 },
  @{ Name = $VpsIp; Port = 80 },
  @{ Name = $VpsIp; Port = 443 }
)
Run-Cmd "Quick TCP connect matrix" {
  $rows = foreach ($t in $targets) { Test-TcpQuick -ComputerName $t.Name -Port $t.Port }
  $rows | Format-Table -AutoSize | Out-String
}
Run-Cmd "Test-NetConnection $HostName -Port 80" {
  Test-NetConnection $HostName -Port 80 -WarningAction SilentlyContinue |
    Select-Object ComputerName, RemoteAddress, RemotePort, NameResolutionSucceeded, TcpTestSucceeded, PingSucceeded |
    Format-List | Out-String
}
Run-Cmd "Test-NetConnection $HostName -Port 443" {
  Test-NetConnection $HostName -Port 443 -WarningAction SilentlyContinue |
    Select-Object ComputerName, RemoteAddress, RemotePort, NameResolutionSucceeded, TcpTestSucceeded, PingSucceeded |
    Format-List | Out-String
}
Run-Cmd "Test-NetConnection $VpsIp -Port 22" {
  Test-NetConnection $VpsIp -Port 22 -WarningAction SilentlyContinue |
    Select-Object ComputerName, RemoteAddress, RemotePort, TcpTestSucceeded, PingSucceeded |
    Format-List | Out-String
}
Run-Cmd "Test-NetConnection $VpsIp -Port 80" {
  Test-NetConnection $VpsIp -Port 80 -WarningAction SilentlyContinue |
    Select-Object ComputerName, RemoteAddress, RemotePort, TcpTestSucceeded, PingSucceeded |
    Format-List | Out-String
}
Run-Cmd "Test-NetConnection $VpsIp -Port 443" {
  Test-NetConnection $VpsIp -Port 443 -WarningAction SilentlyContinue |
    Select-Object ComputerName, RemoteAddress, RemotePort, TcpTestSucceeded, PingSucceeded |
    Format-List | Out-String
}

Section "3) Routing"
Run-Cmd "tracert -d -w 2000 $HostName (max 20 hops)" {
  & tracert.exe -d -w 2000 -h 20 $HostName 2>&1 | Out-String
}
Run-Cmd "tracert -d -w 2000 $VpsIp (max 20 hops)" {
  & tracert.exe -d -w 2000 -h 20 $VpsIp 2>&1 | Out-String
}
Run-Cmd "pathping -n -q 25 -w 1000 -h 20 $HostName" {
  # pathping can take several minutes; keep query count modest
  & pathping.exe -n -q 25 -w 1000 -h 20 $HostName 2>&1 | Out-String
}

Section "4) HTTP / HTTPS (curl)"
$curl = Get-Command curl.exe -ErrorAction SilentlyContinue
if (-not $curl) {
  Run-Cmd "curl.exe missing" { "curl.exe not found on PATH" }
} else {
  Run-Cmd "curl -Iv https://$HostName" {
    & curl.exe -Iv --max-time 25 --connect-timeout $TimeoutSec "https://$HostName/" 2>&1 | Out-String
  }
  Run-Cmd "curl -Iv http://$HostName" {
    & curl.exe -Iv --max-time 25 --connect-timeout $TimeoutSec "http://$HostName/" 2>&1 | Out-String
  }
  Run-Cmd "curl timings https://$HostName" {
    & curl.exe -sS -o NUL --max-time 25 --connect-timeout $TimeoutSec `
      -w "dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total} code=%{http_code} size=%{size_download}`n" `
      "https://$HostName/" 2>&1 | Out-String
  }
  Run-Cmd "curl timings direct https://$VpsIp with Host header" {
    & curl.exe -sS -o NUL --max-time 25 --connect-timeout $TimeoutSec `
      --resolve "${HostName}:443:${VpsIp}" `
      -w "dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total} code=%{http_code}`n" `
      "https://$HostName/" 2>&1 | Out-String
  }
}

Section "5) TLS handshake + certificate"
Run-Cmd "SslStream handshake to ${HostName}:443" {
  Get-TlsDetails -TargetHost $HostName
}
if ($curl) {
  Run-Cmd "openssl-like via curl -v --tlsv1.2" {
    & curl.exe -sv --tlsv1.2 --max-time 25 --connect-timeout $TimeoutSec "https://$HostName/" -o NUL 2>&1 |
      Select-String -Pattern "SSL|TLS|certificate|subject|issuer|expire|Connected|Trying|ALPN|error|fail" |
      ForEach-Object { $_.Line }
  }
}

Section "6) MTU / Don't-Fragment probes"
Run-Cmd "ping DF size sweep to $HostName" {
  Test-MtuPath -Target $HostName
}
Run-Cmd "ping DF size sweep to $VpsIp" {
  Test-MtuPath -Target $VpsIp
}
Run-Cmd "Interface MTU" {
  Get-NetIPInterface -AddressFamily IPv4 |
    Where-Object { $_.ConnectionState -eq 'Connected' } |
    Select-Object InterfaceAlias, NlMtu, Dhcp, RouterDiscovery |
    Format-Table -AutoSize | Out-String
}

Section "7) Summary hints (auto)"
Run-Cmd "Quick classification hints" {
  @"
Interpret next to hotspot report:
- DNS differs (A record / resolver) => ISP DNS / resolver issue
- Hostname TCP fails but VPS IP TCP works => DNS or name-based filtering
- Ports 80/443 fail on both hostname and IP => routing / ISP / VPS firewall / middlebox
- Port 22 fails only on Jio while 443 works => SSH filtered by ISP or VPS allowlist (less likely if hotspot SSH works to same IP)
- TCP connects but TLS fails => TLS interception / SNI blocking / MTU blackhole on large handshake records
- DF ping fails above N while hotspot succeeds higher => MTU / PPPoE / tunnel overhead on Jio path
- pathping loss near last ISP hop => Jio routing; loss near destination ASN => VPS/provider edge
"@
}

if ($transcriptStarted) {
  Stop-Transcript | Out-Null
} else {
  $sb.ToString() | Set-Content -Path $outPath -Encoding UTF8
}

Write-Host ""
Write-Host "Saved: $outPath" -ForegroundColor Green
Write-Host "Next: switch to mobile hotspot and run:" -ForegroundColor Yellow
Write-Host "  powershell -ExecutionPolicy Bypass -File .\scripts\network-diagnostics.ps1 -OutFile diagnostics-hotspot.txt"
