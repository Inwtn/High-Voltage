@echo off
title Previa da High Voltage
cd /d "%~dp0previa"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta instalar o Node neste computador. Baixe em https://nodejs.org e abra este arquivo de novo.
  pause
  exit /b
)
if not exist node_modules (
  echo Preparando a previa, so na primeira vez...
  call npm install --no-audit --no-fund
)
node passeio.mjs
if errorlevel 1 pause
