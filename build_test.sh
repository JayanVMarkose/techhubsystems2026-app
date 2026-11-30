#!/usr/bin/env bash
set -e

echo "Building Backend..."
cd Backend_DotNetCore
dotnet restore TechHubApi.csproj
dotnet build TechHubApi.csproj
cd ..

echo "Installing Frontend Dependencies..."
cd Frontend_Angular
npm install --no-audit --no-fund --loglevel info || npm install --legacy-peer-deps --no-audit --no-fund --loglevel info
echo "Building Frontend..."
npx ng build --configuration production
cd ..
echo "Build Complete!"
