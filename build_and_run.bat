@echo off
setlocal enabledelayedexpansion
echo ====================================================
echo   Tech Hub Systems - Automated Build ^& Run (Windows)
echo ====================================================

echo [1/4] Restoring and building .NET 8 Backend...
cd Backend_DotNetCore
dotnet restore TechHubApi.csproj
if errorlevel 1 (
    echo [ERROR] .NET restore failed. Ensure .NET 8 SDK is installed.
    pause
    exit /b 1
)
dotnet build TechHubApi.csproj
if errorlevel 1 (
    echo [ERROR] .NET build failed.
    pause
    exit /b 1
)

echo [2/4] Starting .NET 8 Web API on http://localhost:5000 ...
start "TechHubApi Backend" cmd /k "dotnet run --project TechHubApi.csproj --urls=http://localhost:5000"
cd ..

echo [3/4] Installing dependencies and building Angular 17 Frontend...
cd Frontend_Angular
call npm install --no-audit --no-fund --loglevel info
if errorlevel 1 (
    echo [WARN] Standard npm install failed (possibly due to SSL/proxy certificate). Retrying with legacy-peer-deps...
    call npm install --legacy-peer-deps --no-audit --no-fund --loglevel info
    if errorlevel 1 (
        echo [ERROR] npm install failed. Check network/proxy or certificate settings.
        pause
        exit /b 1
    )
)

echo [4/4] Starting Angular Frontend on http://localhost:4200 ...
call npm start
