$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Magenta
Write-Host "   ReaPorta - Kompletni instalace a zkopirovani na PC     " -ForegroundColor Magenta
Write-Host "==========================================================" -ForegroundColor Magenta
Write-Host ""

function Refresh-Path {
  $machinePath = [System.Environment]::GetEnvironmentVariable("Path", "Machine")
  $userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
  $env:Path = "$machinePath;$userPath"
}

function Install-IfMissing {
  param([string]$Cmd, [string]$Label, [string]$WingetId)
  if (-not (Get-Command $Cmd -ErrorAction SilentlyContinue)) {
    Write-Host "Instaluji $Label pres winget..." -ForegroundColor Yellow
    winget install --id $WingetId -e --accept-package-agreements --accept-source-agreements
    Refresh-Path
  } else {
    Write-Host "[OK] $Label je nainstalovan." -ForegroundColor Green
  }
}

Install-IfMissing -Cmd "git" -Label "Git" -WingetId "Git.Git"
Install-IfMissing -Cmd "node" -Label "Node.js 22 LTS" -WingetId "OpenJS.NodeJS.LTS"
Install-IfMissing -Cmd "docker" -Label "Docker Desktop" -WingetId "Docker.DockerDesktop"

$DesktopDir = [Environment]::GetFolderPath("Desktop")
if (-not $DesktopDir -or -not (Test-Path $DesktopDir)) {
  $DesktopDir = $HOME
}
$TargetDir = Join-Path $DesktopDir "ReaPorta"

if (Test-Path (Join-Path $TargetDir ".git")) {
  Write-Host "Slozka $TargetDir jiz existuje - stahuji nejnovejsi zmeny (git pull)..." -ForegroundColor Cyan
  Set-Location $TargetDir
  git pull origin main
} else {
  Write-Host "Kopiruji projekt ReaPorta do $TargetDir..." -ForegroundColor Cyan
  git clone https://github.com/stoyka95/ReaPorta.git $TargetDir
  Set-Location $TargetDir
}

& (Join-Path $TargetDir "scripts\setup-windows.ps1")
