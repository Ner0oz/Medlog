FROM mcr.microsoft.com/dotnet/sdk:10.0.405 AS build
WORKDIR /source

# Restore first, so this layer is reused until a project file changes.
COPY global.json ./
COPY src/Medlog.Api/Medlog.Api.csproj src/Medlog.Api/
COPY src/Medlog.Application/Medlog.Application.csproj src/Medlog.Application/
COPY src/Medlog.Domain/Medlog.Domain.csproj src/Medlog.Domain/
COPY src/Medlog.Infrastructure/Medlog.Infrastructure.csproj src/Medlog.Infrastructure/
RUN dotnet restore src/Medlog.Api

COPY src/ src/
RUN dotnet publish src/Medlog.Api --configuration Release --no-restore --output /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Medlog.Api.dll"]
