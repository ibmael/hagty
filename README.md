# Hagty

Premium dark-mode personal inventory app. Local-first on the device. Cloud sync is a later, optional phase.

## Layout

| Path | Role |
| --- | --- |
| `front-end/` | Expo, React Native, TypeScript, Expo Router |
| `back-end/` | ASP.NET Core Web API (Phase 6 only) |
| `docs/` | Roadmap, architecture, and database |

## Stack

- UI: Expo, React Native, TypeScript, Expo Router
- Local database: expo-sqlite
- State: Zustand
- Validation: Zod
- API: ASP.NET Core Web API, Phase 6 only

## Design

| Token | Hex |
| --- | --- |
| Background | `#101412` |
| Surface | `#191F1C` |
| Card | `#222B26` |
| Primary | `#36C98F` |
| Secondary | `#1E8E65` |
| Text | `#F4F7F5` |
| Muted | `#929D96` |
| Danger | `#F07171` |
| Warning | `#F3B95F` |

## Status

Phase 2 SQLite and Phase 3.1 inventory services are implemented in `front-end/`. Inventory screens are not.

See `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, and `docs/DATABASE.md`.
