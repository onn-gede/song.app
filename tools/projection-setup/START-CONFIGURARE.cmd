@echo off
setlocal
if not exist "%~dp0Configurare-Proiectie.ps1" (
  echo Extrage TOATE fisierele din ZIP, apoi porneste din nou START-CONFIGURARE.cmd.
  pause
  exit /b 1
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Configurare-Proiectie.ps1"
if errorlevel 1 pause
