@echo off
cd /d "%~dp0"
py -3 --version >nul 2>nul
if errorlevel 1 (
 python demo.py
) else (
 py -3 demo.py
)
if errorlevel 1 pause
