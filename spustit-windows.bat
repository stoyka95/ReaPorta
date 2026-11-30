@echo off
chcp 65001 >nul
title ReaPorta - Spusteni na PC
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\setup-windows.ps1"
if errorlevel 1 (
  echo.
  pause
)
