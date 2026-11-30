# Hagty API

Phase 6 is paused. This .NET 10 Web API is the existing authentication code. Do not extend it unless Phase 6 is resumed. The Expo app does not call it.

## Configure

From this directory:

```powershell
dotnet user-secrets --project src/Hagty.Api set "ConnectionStrings:Default" "Host=localhost;Port=5432;Database=hagty;Username=hagty;Password=YOUR_PASSWORD"
dotnet user-secrets --project src/Hagty.Api set "Jwt:SigningKey" "replace-with-at-least-32-random-characters"
```

The same values can be set as `ConnectionStrings__Default` and `Jwt__SigningKey`.

## Run

```powershell
dotnet tool restore
dotnet ef database update --project src/Hagty.Infrastructure --startup-project src/Hagty.Infrastructure
dotnet run --project src/Hagty.Api
```

Health: `http://localhost:5141/health`

Development OpenAPI: `http://localhost:5141/openapi/v1.json`

See `docs/BACKEND.md` for the approved architecture.
