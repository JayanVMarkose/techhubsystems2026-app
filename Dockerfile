# Stage 1: Build Angular 17 frontend
FROM node:20-alpine AS frontend-build
WORKDIR /src/Frontend_Angular
COPY Frontend_Angular/package*.json ./
RUN npm ci
COPY Frontend_Angular/ ./
RUN npm run build -- --configuration production

# Stage 2: Build and publish .NET 8 backend
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS backend-build
WORKDIR /src/Backend_DotNetCore
COPY Backend_DotNetCore/*.csproj ./
RUN dotnet restore
COPY Backend_DotNetCore/ ./
RUN dotnet publish -c Release -o /app/publish

# Stage 3: Final runtime image serving both .NET API and Angular static app
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=backend-build /app/publish ./
COPY --from=frontend-build /src/Frontend_Angular/dist/tech-hub-systems/browser ./wwwroot

EXPOSE 8080
ENTRYPOINT ["dotnet", "TechHubApi.dll"]
