@echo off
setlocal enabledelayedexpansion
title SYNAPSE - AI Platform
color 0A

cd /d "%~dp0"

echo.
echo ========================================
echo   SYNAPSE - AI-Powered Platform
echo   Created by TUSHAR
echo ========================================
echo.

REM Check for stop command
if /i "%~1"=="stop" (
    echo Stopping all services...
    taskkill /IM node.exe /F 2>nul
    taskkill /IM python.exe /F 2>nul
    taskkill /IM uvicorn.exe /F 2>nul
    echo Done!
    pause
    exit /b
)

echo [1/8] Killing existing processes...
taskkill /IM node.exe /F 2>nul
taskkill /IM python.exe /F 2>nul
taskkill /IM uvicorn.exe /F 2>nul
timeout /t 2 >nul
echo Done!
echo.

echo [2/8] Starting Docker services...
docker-compose up -d redis rabbitmq 2>nul
if errorlevel 1 (
    echo Docker not running - skipping
) else (
    echo Docker services started
)
echo.

echo [3/8] Setting environment...
set DEMO_MODE=true
set NODE_ENV=demo
echo Demo mode enabled
echo.

echo [4/8] Preparing frontend...
if not exist "frontend\.env.local" (
    echo PORT=3001> "frontend\.env.local"
    echo NEXT_PUBLIC_API_URL=http://localhost:3000>> "frontend\.env.local"
    echo NEXT_PUBLIC_SOCKET_URL=http://localhost:3000>> "frontend\.env.local"
)
if exist "frontend\.next" rd /s /q "frontend\.next" 2>nul
echo Frontend ready
echo.

echo [5/8] Setting up demo data...
call npm run setup:full 2>nul
if errorlevel 1 (
    echo Demo data setup had warnings - continuing
) else (
    echo Demo data ready
)
echo.

echo [6/8] Starting Backend on port 3000...
start "SYNAPSE-Backend" cmd /c "cd /d "%~dp0" && set DEMO_MODE=true && set NODE_ENV=demo && npm run dev"
timeout /t 3 >nul
echo Backend started
echo.

echo [7/8] Starting Athena on port 8000...
start "SYNAPSE-Athena" cmd /c "cd /d "%~dp0athena-service" && set DEMO_MODE=true && python -m uvicorn app.main:app --reload --port 8000 2>nul || echo Athena not available"
timeout /t 2 >nul
echo Athena started
echo.

echo [8/8] Starting Frontend on port 3001...
start "SYNAPSE-Frontend" cmd /c "cd /d "%~dp0frontend" && npm run dev"
timeout /t 5 >nul
echo Frontend started
echo.

echo ========================================
echo   ALL SERVICES STARTED!
echo ========================================
echo.
echo   Frontend: http://localhost:3001
echo   Backend:  http://localhost:3000
echo   Athena:   http://localhost:8000
echo.
echo   Login: alex.chen@synapse.com
echo   Pass:  demo123
echo.
echo ========================================
echo.
echo Waiting 10 seconds for services...
timeout /t 10 >nul

echo Opening browser...
start http://localhost:3001

echo.
echo Press any key to exit (services will keep running)
pause >nul
