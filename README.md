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

Light and dark palettes, Manrope and Cairo, and the provisional brand mark are specified in `docs/DESIGN.md`. The first launch follows the system theme. Appearance settings are stored on the device, outside the inventory database.

## Status

Phase 3.2 item screens and the Phase 3.2.1 visual pass are implemented in `front-end/`. Location management and the home dashboard are not.

See `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, and `docs/DATABASE.md`.
