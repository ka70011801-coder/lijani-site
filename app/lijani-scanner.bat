@echo off
chcp 65001 >nul
title Lijani Scanner Bridge
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0lijani-scanner.ps1"
pause
