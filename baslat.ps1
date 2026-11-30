# Maharet — yerel sunucu (Windows). Python, py, npx serve veya PowerShell HttpListener.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$Port = 4173
$Url = "http://localhost:$Port/"

function Open-Browser([string]$u) {
  try { Start-Process $u | Out-Null } catch {
    try { Start-Process "cmd.exe" -ArgumentList "/c start $u" | Out-Null } catch { Write-Host "Tarayici acilamadi; su adresi acin: $u" }
  }
}

function Test-PortOpen([int]$p) {
  try {
    $c = New-Object System.Net.Sockets.TcpClient
    $iar = $c.BeginConnect('127.0.0.1', $p, $null, $null)
    $ok = $iar.AsyncWaitHandle.WaitOne(250, $false)
    if ($ok -and $c.Connected) { $c.Close(); return $true }
    $c.Close(); return $false
  } catch { return $false }
}

if (Test-PortOpen $Port) {
  Write-Host "4173 portu zaten acik. Tarayici aciliyor: $Url"
  Open-Browser $Url
  Write-Host "Bu pencereyi kapatabilirsiniz; sunucu baska bir surecte calisiyor olabilir."
  exit 0
}

function Find-Cmd([string]$name) {
  $c = Get-Command $name -ErrorAction SilentlyContinue
  if ($c) { return $c.Source }
  return $null
}

$python = Find-Cmd 'python'
if (-not $python) { $python = Find-Cmd 'python3' }
$pyLauncher = Find-Cmd 'py'
$npx = Find-Cmd 'npx'

Write-Host ""
Write-Host "  Maharet yerel olarak aciliyor"
Write-Host "  Klasor : $PWD"
Write-Host "  Adres  : $Url"
Write-Host "  Durdurmak icin bu pencerede Ctrl+C basin."
Write-Host ""

# Start server in a way that keeps this window attached.
$started = $false

if ($python) {
  Write-Host "Python ile sunucu baslatiliyor..."
  Open-Browser $Url
  & $python -m http.server $Port --bind 127.0.0.1
  exit $LASTEXITCODE
}

if ($pyLauncher) {
  Write-Host "py baslaticisi ile sunucu baslatiliyor..."
  Open-Browser $Url
  & $pyLauncher -3 -m http.server $Port --bind 127.0.0.1
  exit $LASTEXITCODE
}

if ($npx) {
  Write-Host "npx serve ile sunucu baslatiliyor..."
  Open-Browser $Url
  & $npx --yes serve -p $Port -l $Port .
  exit $LASTEXITCODE
}

# Built-in HttpListener fallback — no extra software required.
Write-Host "Python/Node bulunamadi. PowerShell ile gomulu sunucu baslatiliyor..."
Add-Type -AssemblyName System.Net.Http
$root = (Get-Location).Path
$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
try {
  $listener.Start()
} catch {
  Write-Host "HttpListener baslatilamadi (bu port icin URL ACL gerekebilir)."
  Write-Host $_.Exception.Message
  Write-Host "Cozum: Python kurup baslat.bat dosyasini tekrar calistirin."
  Pause
  exit 1
}
Open-Browser $Url
Write-Host "Sunucu hazir: $Url"

function Get-Mime([string]$ext) {
  switch ($ext.ToLowerInvariant()) {
    '.html' { 'text/html; charset=utf-8' }
    '.htm'  { 'text/html; charset=utf-8' }
    '.js'   { 'text/javascript; charset=utf-8' }
    '.mjs'  { 'text/javascript; charset=utf-8' }
    '.css'  { 'text/css; charset=utf-8' }
    '.json' { 'application/json; charset=utf-8' }
    '.webmanifest' { 'application/manifest+json; charset=utf-8' }
    '.svg'  { 'image/svg+xml' }
    '.png'  { 'image/png' }
    '.jpg'  { 'image/jpeg' }
    '.jpeg' { 'image/jpeg' }
    '.woff' { 'font/woff' }
    '.woff2'{ 'font/woff2' }
    '.ttf'  { 'font/ttf' }
    '.otf'  { 'font/otf' }
    '.ico'  { 'image/x-icon' }
    '.txt'  { 'text/plain; charset=utf-8' }
    '.map'  { 'application/json' }
    default { 'application/octet-stream' }
  }
}

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response
    try {
      $rel = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($rel)) { $rel = 'index.html' }
      $rel = $rel -replace '/', [IO.Path]::DirectorySeparatorChar
      $full = [IO.Path]::GetFullPath((Join-Path $root $rel))
      if (-not $full.StartsWith([IO.Path]::GetFullPath($root))) {
        $res.StatusCode = 403
        $bytes = [Text.Encoding]::UTF8.GetBytes('Forbidden')
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } elseif ((Test-Path $full -PathType Container)) {
        $idx = Join-Path $full 'index.html'
        if (Test-Path $idx) { $full = $idx } else { $res.StatusCode = 403 }
        if ($res.StatusCode -ne 403) {
          $bytes = [IO.File]::ReadAllBytes($full)
          $res.ContentType = 'text/html; charset=utf-8'
          $res.ContentLength64 = $bytes.Length
          $res.OutputStream.Write($bytes, 0, $bytes.Length)
        }
      } elseif (Test-Path $full -PathType Leaf) {
        $bytes = [IO.File]::ReadAllBytes($full)
        $res.ContentType = Get-Mime ([IO.Path]::GetExtension($full))
        $res.ContentLength64 = $bytes.Length
        $res.Headers.Add('Cache-Control', 'no-cache')
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $res.StatusCode = 404
        $bytes = [Text.Encoding]::UTF8.GetBytes('Not found')
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      }
    } catch {
      try { $res.StatusCode = 500 } catch {}
    } finally {
      try { $res.OutputStream.Close() } catch {}
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
