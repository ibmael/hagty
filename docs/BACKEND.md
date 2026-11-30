# Backend

Phase 6 is paused. This document describes the authentication code that already exists in `back-end/`. Leave that code in place. Do not add endpoints, inventory tables, sync, or a mobile client unless Phase 6 is explicitly resumed.

Hagty is a personal, offline-first app for one user. The phone does not need an account. Inventory stays in `hagty.db`. Theme preferences stay in AsyncStorage.

## Solution

ASP.NET Core on .NET 10, EF Core, PostgreSQL, ASP.NET Core Identity, and JWT. The installed SDK on this machine is 11.0.100. The projects target `net10.0`, which the .NET 10.0.15 targeting pack can build.

```text
back-end/
  Hagty.slnx
  src/Hagty.Api/              HTTP, JWT, OpenAPI, health
  src/Hagty.Application/      registration, login, refresh, logout
  src/Hagty.Domain/           account and refresh-session models
  src/Hagty.Infrastructure/   EF Core, Identity, PostgreSQL
  tests/Hagty.Application.Tests
  tests/Hagty.Api.Tests
```

Secrets come from the environment or `dotnet user-secrets`. `appsettings.json` keeps the key names and empty secret values.

| Setting | Environment variable |
| --- | --- |
| `ConnectionStrings:Default` | `ConnectionStrings__Default` |
| `Jwt:SigningKey` | `Jwt__SigningKey` (at least 32 characters) |
| `Jwt:Issuer` | `Jwt__Issuer` |
| `Jwt:Audience` | `Jwt__Audience` |

Access tokens last 15 minutes. Refresh tokens last 30 days. The raw refresh token is returned once. The database stores its SHA-256 hash. Refresh rotates the token in one transaction. Presenting a revoked token revokes the rest of that token family. Logout revokes the presented token and can be repeated. Passwords use Identity hashing. Failed sign-in attempts lock the account after five tries. Unknown users, wrong passwords, and lockouts return the same message.

The user id comes from the JWT `sub` claim. `/api/auth/me` ignores any user id in the query string.

## Endpoints in 6.2

| Method | Path | Role |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account and issue tokens |
| POST | `/api/auth/login` | Issue tokens |
| POST | `/api/auth/refresh` | Rotate a refresh token |
| POST | `/api/auth/logout` | Revoke a refresh token |
| GET | `/api/auth/me` | Current account |
| GET | `/health` | Process is up |
| GET | `/health/ready` | PostgreSQL can be reached |
| GET | `/openapi/v1.json` | OpenAPI document in Development |

Apply the schema with `dotnet ef database update` from `back-end/` after the connection string is set. Startup does not migrate automatically.

## Paused sync notes

These decisions belong to Phase 6 and are not the active product plan. They stay here so the paused design can be resumed later.

**Strict isolation.** Every future inventory row belongs to the Identity user id. Queries use the id from the validated token. A row owned by someone else is a 404.

**Guest data.** The server does not create guest users. Local rows stay on the device through logout, a failed sync, and an account that never opts in. Upload happens only after the person signs in and confirms that this device's inventory should be sent.

**Mobile tokens.** When the app stores tokens, they go in the platform secure store. They do not go in AsyncStorage, SQLite, or logs.

**Idempotent sync.** A later `POST /api/sync` accepts a client `mutationId`. The server stores that id for the user. Sending the same id again returns the original outcome and does not apply the change twice.

**Conflicts.** The server assigns the next version when it commits a change. The client sends the `baseVersion` it last read. A matching version applies the change. A mismatch returns the current server row and version. Client timestamps are stored as metadata and do not choose the winner. A delete writes a tombstone at the next server version. Deleting a location still clears `locationId` on its items, matching SQLite `ON DELETE SET NULL`.

## Active product

Categories, consumption, receipts, expiry, shopping, expenses, barcodes, localization, backup, the visual redesign, and release are Phases 7–16 in `docs/ROADMAP.md`. They are local features, not backend work.
