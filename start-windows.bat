@echo off
setlocal
set "ROOT=%~dp0"

echo ======================================================
echo   MediCore - Smart Hospital Management Platform
echo ======================================================
echo.

where node >nul 2>nul
if errorlevel 1 (echo ERROR: Node.js is not installed or not in PATH.& pause& exit /b 1)
where python >nul 2>nul
if errorlevel 1 (echo ERROR: Python is not installed or not in PATH.& pause& exit /b 1)
where javac >nul 2>nul
if errorlevel 1 (echo ERROR: JDK is required. javac was not found in PATH.& pause& exit /b 1)
where java >nul 2>nul
if errorlevel 1 (echo ERROR: Java runtime was not found in PATH.& pause& exit /b 1)

if not exist "%ROOT%build\java" mkdir "%ROOT%build\java"
echo [1/4] Compiling Java billing service...
javac -d "%ROOT%build\java" "%ROOT%services\java\OperationsService.java"
if errorlevel 1 (echo Java compilation failed. Check your JDK installation.& pause& exit /b 1)

echo [2/4] Starting Python analytics service...
start "MediCore - Python Analytics" /D "%ROOT%" cmd /k python services\analytics.py

echo [3/4] Starting Java operations service...
start "MediCore - Java Operations" /D "%ROOT%" cmd /k java -cp build\java medicore.OperationsService

echo [4/4] Starting Node.js dashboard server...
start "MediCore - Node Server" /D "%ROOT%" cmd /k node server.js

echo.
echo Services are opening in separate terminal windows.
echo Keep all three windows open while using MediCore.
timeout /t 5 /nobreak >nul
start "" "http://127.0.0.1:3000"
echo Dashboard: http://127.0.0.1:3000
echo.
echo To stop MediCore, close the three service windows.
pause
endlocal
