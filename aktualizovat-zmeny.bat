@echo off
chcp 65001 >nul
title ReaPorta - Aktualizace a spusteni na PC
cd /d "%~dp0"

echo [1/2] Stahuji nejnovejsi zmeny z vetve main...
git pull origin main
if errorlevel 1 (
  echo.
  echo Chyba pri stahovani zmen (git pull origin main).
  pause
  exit /b 1
)

echo.
echo [2/2] Spoustim pripravu prostredi, migrace a vyvojovy server...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\setup-windows.ps1"
if errorlevel 1 (
  echo.
  pause
  exit /b 1
)
