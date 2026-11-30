#!/usr/bin/env bash
set -e

echo "===================================================="
echo "  Tech Hub Systems - Automated Build & Run Script"
echo "===================================================="

echo "[1/4] Restoring and building .NET 8 Backend..."
cd Backend_DotNetCore
dotnet restore TechHubApi.csproj
dotnet build TechHubApi.csproj

echo "[2/4] Starting .NET 8 Web API on http://localhost:5000 ..."
dotnet run --project TechHubApi.csproj --urls="http://localhost:5000" &
BACKEND_PID=$!
trap "kill $BACKEND_PID 2>/dev/null || true" EXIT
cd ..

echo "[3/4] Installing dependencies and building Angular 17 Frontend..."
cd Frontend_Angular
npm install --no-audit --no-fund --loglevel info || npm install --legacy-peer-deps --no-audit --no-fund --loglevel info
npm run build

echo "[4/4] Starting Angular Frontend on http://localhost:4200 ..."
npm start
