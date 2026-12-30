@echo off
cd /d "%~dp0backend"
if not exist .venv\Scripts\python.exe (
  echo Creating Python environment...
  py -m venv .venv
  if errorlevel 1 goto error
)
echo Installing backend requirements...
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto error
echo Starting AI Meeting Twin API at http://localhost:8000
.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
exit /b 0
:error
echo Backend setup failed. Check that Python 3.10 or newer is installed.
pause
