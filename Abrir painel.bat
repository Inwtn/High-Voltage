@echo off
title Painel da High Voltage
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta instalar o Node neste computador. Baixe em https://nodejs.org e abra este arquivo de novo.
  pause
  exit /b
)
node servir.mjs --abrir
