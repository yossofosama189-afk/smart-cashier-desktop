@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo   Build Smart Cashier Windows EXE
echo ==========================================
call npm install
if errorlevel 1 goto error
call npm run build:exe
if errorlevel 1 goto error
echo Done! Open the dist folder to find Smart Cashier .exe files.
pause
exit /b 0
:error
echo Error during build. Install Node.js or use GitHub Actions.
pause
exit /b 1
