@echo off
title Mon cartable
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\demarrer.ps1" & if errorlevel 1 pause
