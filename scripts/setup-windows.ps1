$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

Write-Host ""
Write-Host "====================================================" -ForegroundColor Magenta
Write-Host "   ReaPorta - Automaticka priprava a spusteni (PC)  " -ForegroundColor Magenta
Write-Host "====================================================" -ForegroundColor Magenta
Write-Host ""

function Refresh-Path {
  $machinePath = [System.Environment]::GetEnvironmentVariable("Path", "Machine")
  $userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
  $npmUserDir = Join-Path $env:APPDATA "npm"
  $env:Path = "$machinePath;$userPath;$npmUserDir"
}

Refresh-Path

function Ensure-Tool {
  param(
    [string]$Cmd,
    [string]$Name,
    [string]$WingetId
  )
  if (-not (Get-Command $Cmd -ErrorAction SilentlyContinue)) {
    Write-Host "[1/6] Nastroj $Name neni nainstalovan. Instaluji pres winget..." -ForegroundColor Yellow
    if (Get-Command winget -ErrorAction SilentlyContinue) {
      winget install --id $WingetId -e --accept-package-agreements --accept-source-agreements
      Refresh-Path
    } else {
      Write-Host "Chyba: winget neni dostupny. Nainstalujte prosim $Name rucne a spustte skript znovu." -ForegroundColor Red
      Read-Host "Stisknete Enter pro ukonceni"
      exit 1
    }
  }
}

# 1. Kontrola a pripadna instalace prerekvizit
Ensure-Tool -Cmd "git" -Name "Git" -WingetId "Git.Git"
Ensure-Tool -Cmd "node" -Name "Node.js 22 LTS" -WingetId "OpenJS.NodeJS.LTS"
Ensure-Tool -Cmd "docker" -Name "Docker Desktop" -WingetId "Docker.DockerDesktop"

if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  Write-Host "[1/6] Instaluji spravce balicku pnpm do uzivatelskeho profilu..." -ForegroundColor Cyan
  $npmUserDir = Join-Path $env:APPDATA "npm"
  New-Item -ItemType Directory -Force -Path $npmUserDir | Out-Null
  npm install -g pnpm --prefix "$npmUserDir"
  Refresh-Path
}

if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  Write-Host "Chyba: Nepodarilo se aktivovat pnpm." -ForegroundColor Red
  Read-Host "Stisknete Enter pro ukonceni"
  exit 1
}

# 2. Kontrola behu Docker Desktopu
Write-Host "[2/6] Kontroluji Docker Desktop..." -ForegroundColor Cyan
$dockerReady = $false
cmd /c "docker info >nul 2>&1"
if ($LASTEXITCODE -eq 0) { $dockerReady = $true }

if (-not $dockerReady) {
  $dockerExe = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
  if (Test-Path $dockerExe) {
    Write-Host "Spoustim Docker Desktop na pozadi (muze trvat 30-90 s)..." -ForegroundColor Yellow
    Start-Process $dockerExe
  } else {
    Write-Host "Prosim zapnete aplikaci Docker Desktop." -ForegroundColor Yellow
  }

  for ($i = 1; $i -le 60; $i++) {
    Start-Sleep -Seconds 2
    cmd /c "docker info >nul 2>&1"
    if ($LASTEXITCODE -eq 0) {
      $dockerReady = $true
      break
    }
    Write-Host -NoNewline "."
  }
  Write-Host ""
}

if (-not $dockerReady) {
  Write-Host "Chyba: Docker Desktop stale nebezi (zkontrolujte prosim okno Docker Desktopu, pripadne zda je nainstalovano WSL pres 'wsl --install')." -ForegroundColor Red
  Read-Host "Stisknete Enter pro ukonceni"
  exit 1
}

# 3. Priprava .env s vygenerovanymi tajemstvimi
if (-not (Test-Path ".env")) {
  Write-Host "[3/6] Vytvarim konfiguracni soubor .env..." -ForegroundColor Cyan
  Copy-Item ".env.example" ".env"
  $bytes1 = New-Object byte[] 32
  $bytes2 = New-Object byte[] 24
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($bytes1)
  $rng.GetBytes($bytes2)
  $secret1 = [Convert]::ToBase64String($bytes1)
  $secret2 = [Convert]::ToBase64String($bytes2)

  $content = Get-Content ".env" -Raw
  $content = $content.Replace("change-me-to-a-long-random-string", $secret1)
  $content = $content.Replace("change-me-too", $secret2)
  [System.IO.File]::WriteAllText((Join-Path $RepoRoot ".env"), $content, (New-Object System.Text.UTF8Encoding($false)))
} else {
  Write-Host "[3/6] Konfiguracni soubor .env jiz existuje." -ForegroundColor Green
}

# 4. Instalace zavislosti
Write-Host "[4/6] Instaluji zavislosti projektu (pnpm install)..." -ForegroundColor Cyan
pnpm install
if ($LASTEXITCODE -ne 0) {
  Write-Host "Chyba pri pnpm install." -ForegroundColor Red
  Read-Host "Stisknete Enter pro ukonceni"
  exit 1
}

# 5. Spusteni PostgreSQL 16 v Dockeru a naplneni dat
Write-Host "[5/6] Spoustim databazi PostgreSQL 16 v Dockeru..." -ForegroundColor Cyan
docker compose up -d db
if ($LASTEXITCODE -ne 0) {
  Write-Host "Chyba pri spousteni kontejneru PostgreSQL." -ForegroundColor Red
  Read-Host "Stisknete Enter pro ukonceni"
  exit 1
}

Write-Host "Cekam na pripravenost PostgreSQL..." -ForegroundColor Cyan
for ($i = 1; $i -le 45; $i++) {
  cmd /c "docker compose exec -T db pg_isready -U postgres >nul 2>&1"
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 1
}

$initMarker = Join-Path $RepoRoot "storage\.initialized"
if (-not (Test-Path $initMarker)) {
  Write-Host "Prvni spusteni: vytvarim tabulky, fotky a 400 ukazkovych nabidek (pnpm db:reset)..." -ForegroundColor Cyan
  pnpm db:reset
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Chyba pri inicializaci databaze (pnpm db:reset)." -ForegroundColor Red
    Read-Host "Stisknete Enter pro ukonceni"
    exit 1
  }
  New-Item -ItemType Directory -Force -Path (Join-Path $RepoRoot "storage") | Out-Null
  Set-Content -Path $initMarker -Value (Get-Date -Format o)
} else {
  Write-Host "Databaze jiz byla naplnena, kontroluji migrace (pnpm db:migrate)..." -ForegroundColor Green
  pnpm db:migrate
}

# 6. Spusteni vyvojoveho serveru a otevreni prohlizece
Write-Host ""
Write-Host "====================================================" -ForegroundColor Green
Write-Host " ReaPorta je pripravena! Spoustim server na portu 3000" -ForegroundColor Green
Write-Host "----------------------------------------------------" -ForegroundColor Green
Write-Host " Testovaci ucty (spolecne heslo: Heslo12345!):"
Write-Host "   Admin   (/admin)     : admin@reaporta.test"
Write-Host "   Makler  (/dashboard) : makler@reaporta.test"
Write-Host "   Uzivatel(/ucet)      : uzivatel@reaporta.test"
Write-Host "====================================================" -ForegroundColor Green
Write-Host ""

Start-Job -ScriptBlock {
  Start-Sleep -Seconds 5
  Start-Process "http://localhost:3000"
} | Out-Null

pnpm dev
