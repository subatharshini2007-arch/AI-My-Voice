@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Installing frontend packages...
  npm install
  if errorlevel 1 goto error
)
echo Starting AI Meeting Twin at http://localhost:3000
npm run dev
exit /b 0
:error
echo Frontend setup failed. Check that Node.js 20.9 or newer is installed.
pause
