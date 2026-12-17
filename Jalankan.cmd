@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
 py -3 --version >nul 2>nul
 if errorlevel 1 (
  python -m venv .venv
 ) else (
  py -3 -m venv .venv
 )
)
if not exist ".venv\Scripts\python.exe" goto gagal
set "PY=.venv\Scripts\python.exe"
"%PY%" -m pip install -r backend\requirements.txt || goto gagal
if not exist "model-ai\artifacts\intent.json" "%PY%" model-ai\train.py
echo Buka http://127.0.0.1:8000 setelah server siap. Tekan Ctrl+C untuk berhenti.
"%PY%" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
pause
exit /b
:gagal
echo Periksa instalasi Python 3.12 dan koneksi internet.
pause
exit /b 1
