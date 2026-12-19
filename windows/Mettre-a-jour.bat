@echo off
title Mon cartable - mise a jour
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\mettre-a-jour.ps1" & pause & exit /b
