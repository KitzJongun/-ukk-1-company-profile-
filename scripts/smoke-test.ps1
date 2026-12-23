param(
    [string]$ApiBase = "http://127.0.0.1:8000/api",
    [string]$WebBase = "http://localhost:3000",
    [string]$AdminEmail = "admin@example.com",
    [string]$AdminPassword = "password"
)

$ErrorActionPreference = "Stop"
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

$ApiBase = $ApiBase.TrimEnd("/")
$WebBase = $WebBase.TrimEnd("/")

$script:passed = 0
$script:failed = 0
$script:token = $null
$script:headers = @{ Accept = "application/json" }
$script:cleanupContactId = $null

function Pass([string]$name) {
    $script:passed++
    Write-Host "[PASS] $name" -ForegroundColor Green
}

function Fail([string]$name, [string]$detail) {
    $script:failed++
    Write-Host "[FAIL] $name -> $detail" -ForegroundColor Red
}

function Assert-True([bool]$condition, [string]$message) {
    if (-not $condition) { throw $message }
}

function Test-Step([string]$name, [scriptblock]$action) {
    try {
        & $action
        Pass $name
    } catch {
        Fail $name $_.Exception.Message
    }
}

Write-Host "=== Smoke Test Nusantara Digital ===" -ForegroundColor Cyan
Write-Host "API: $ApiBase"
Write-Host "Web: $WebBase"
Write-Host ""

# ---------- 1. API publik ----------
Test-Step "API publik: GET /settings" {
    $res = Invoke-RestMethod -Uri "$ApiBase/settings" -TimeoutSec 20
    Assert-True ($null -ne $res.data) "Payload data tidak ditemukan"
    Assert-True ([bool]$res.data.email) "Key email tidak ada di pengaturan"
}

Test-Step "API publik: GET /services (minimal 1 layanan)" {
    $res = Invoke-RestMethod -Uri "$ApiBase/services" -TimeoutSec 20
    Assert-True (@($res.data).Count -ge 1) "Daftar layanan kosong"
}

Test-Step "API publik: GET /services/{slug}" {
    $res = Invoke-RestMethod -Uri "$ApiBase/services/aplikasi-web" -TimeoutSec 20
    Assert-True ($res.data.slug -eq "aplikasi-web") "Detail layanan tidak sesuai"
}

Test-Step "API publik: GET /portfolios (minimal 1 portofolio)" {
    $res = Invoke-RestMethod -Uri "$ApiBase/portfolios" -TimeoutSec 20
    Assert-True (@($res.data).Count -ge 1) "Daftar portofolio kosong"
}

Test-Step "API publik: GET /pages/about" {
    $res = Invoke-RestMethod -Uri "$ApiBase/pages/about" -TimeoutSec 20
    Assert-True ($res.data.slug -eq "about") "Halaman about tidak ditemukan"
}

# ---------- 2. Halaman web publik ----------
$webPages = @(
    @{ Name = "Beranda"; Path = "/"; Pattern = "Nusantara Digital" },
    @{ Name = "About"; Path = "/about"; Pattern = "Tentang Kami" },
    @{ Name = "Services"; Path = "/services"; Pattern = "Layanan yang kami kerjakan" },
    @{ Name = "Portfolio"; Path = "/portfolio"; Pattern = "Proyek yang kami kerjakan" },
    @{ Name = "Contact"; Path = "/contact"; Pattern = "Formulir pelaporan" }
)

foreach ($page in $webPages) {
    Test-Step "Halaman publik: $($page.Path)" {
        $res = Invoke-WebRequest -Uri "$WebBase$($page.Path)" -UseBasicParsing -TimeoutSec 40
        Assert-True ($res.StatusCode -eq 200) "Status $($res.StatusCode)"
        Assert-True ($res.Content -match [regex]::Escape($page.Pattern)) "Teks '$($page.Pattern)' tidak ditemukan"
    }
}

# ---------- 3. Guard admin ----------
Test-Step "Guard: /admin/dashboard tanpa token redirect ke /admin/login" {
    try {
        $res = Invoke-WebRequest -Uri "$WebBase/admin/dashboard" -UseBasicParsing -MaximumRedirection 0 -TimeoutSec 20 -ErrorAction Stop
        Assert-True (($res.StatusCode -eq 307) -or ($res.StatusCode -eq 302)) "Status tak terduga: $($res.StatusCode)"
    } catch {
        $response = $_.Exception.Response
        if ($null -eq $response) { throw $_.Exception.Message }
        $code = [int]$response.StatusCode
        Assert-True (($code -eq 307) -or ($code -eq 302)) "Status tak terduga: $code"
        $location = "$($response.Headers.Location)"
        Assert-True ($location -match "/admin/login") "Redirect tidak ke /admin/login (dapat: $location)"
    }
}

# ---------- 4. Login admin & endpoint admin ----------
Test-Step "Admin: login dan memperoleh token" {
    $body = @{ email = $AdminEmail; password = $AdminPassword } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$ApiBase/admin/login" -Method Post -ContentType "application/json" -Headers @{ Accept = "application/json" } -Body $body -TimeoutSec 20
    Assert-True ([bool]$res.token) "Token tidak diterima"
    $script:token = $res.token
    $script:headers = @{ Authorization = "Bearer $($res.token)"; Accept = "application/json" }
}

Test-Step "Admin: GET /admin/me" {
    Assert-True ([bool]$script:token) "Belum login"
    $res = Invoke-RestMethod -Uri "$ApiBase/admin/me" -Headers $script:headers -TimeoutSec 20
    Assert-True ($res.admin.email -eq $AdminEmail) "Email admin tidak sesuai"
}

foreach ($resource in @("pages", "services", "portfolios", "contacts")) {
    Test-Step "Admin: GET /admin/$resource" {
        Assert-True ([bool]$script:token) "Belum login"
        $res = Invoke-RestMethod -Uri "$ApiBase/admin/$resource" -Headers $script:headers -TimeoutSec 20
        Assert-True ($null -ne $res) "Response kosong"
    }
}

Test-Step "Admin: GET /admin/contacts?unread=1" {
    Assert-True ([bool]$script:token) "Belum login"
    $res = Invoke-RestMethod -Uri "$ApiBase/admin/contacts?unread=1&per_page=5" -Headers $script:headers -TimeoutSec 20
    Assert-True ($null -ne $res.meta) "Meta paginasi tidak ditemukan"
}

# ---------- 5. Round-trip formulir kontak -> inbox admin ----------
Test-Step "Kontak: kirim pesan publik -> masuk inbox -> tandai dibaca -> hapus" {
    $unique = [guid]::NewGuid().ToString("N").Substring(0, 8)
    $email = "smoke+$unique@example.com"

    $payload = @{
        name    = "Smoke Test"
        email   = $email
        phone   = "0812 0000 0000"
        subject = "Uji end-to-end"
        message = "Pesan uji otomatis dari scripts/smoke-test.ps1"
        website = ""
    } | ConvertTo-Json

    $created = Invoke-RestMethod -Uri "$ApiBase/contact" -Method Post -ContentType "application/json" -Headers @{ Accept = "application/json" } -Body $payload -TimeoutSec 20
    Assert-True ($created.message -match "berhasil") "Pesan kontak tidak terkirim"

    Assert-True ([bool]$script:token) "Butuh token admin untuk memeriksa inbox"
    $inbox = Invoke-RestMethod -Uri "$ApiBase/admin/contacts?per_page=20" -Headers $script:headers -TimeoutSec 20
    $found = @($inbox.data) | Where-Object { $_.email -eq $email } | Select-Object -First 1
    Assert-True ($null -ne $found) "Pesan tidak ditemukan di inbox admin"

    $script:cleanupContactId = $found.id

    $read = Invoke-RestMethod -Uri "$ApiBase/admin/contacts/$($found.id)/read" -Method Patch -Headers $script:headers -TimeoutSec 20
    Assert-True ($read.data.is_read -eq $true) "Pesan tidak ditandai dibaca"

    $deleted = Invoke-RestMethod -Uri "$ApiBase/admin/contacts/$($found.id)" -Method Delete -Headers $script:headers -TimeoutSec 20
    Assert-True ($deleted.message -match "dihapus") "Pesan gagal dihapus"
    $script:cleanupContactId = $null
}

Test-Step "Admin: logout" {
    if ($script:token) {
        $res = Invoke-RestMethod -Uri "$ApiBase/admin/logout" -Method Post -Headers $script:headers -TimeoutSec 20
        Assert-True ($res.message -match "Logout") "Logout gagal"
    }
}

# Bersihkan pesan uji bila langkah sebelumnya gagal di tengah jalan.
if ($script:cleanupContactId -and $script:token) {
    try {
        Invoke-RestMethod -Uri "$ApiBase/admin/contacts/$($script:cleanupContactId)" -Method Delete -Headers $script:headers -TimeoutSec 20 | Out-Null
    } catch {}
}

Write-Host ""
Write-Host "=== Ringkasan: $($script:passed) lulus, $($script:failed) gagal ===" -ForegroundColor Cyan

if ($script:failed -gt 0) { exit 1 }
exit 0
