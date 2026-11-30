# Hagty

Personal, offline-first home management app for a single user. Authentication, accounts, and cloud sync are deferred.

## Layout

| Path | Role |
| --- | --- |
| `front-end/` | Expo, React Native, TypeScript, Expo Router |
| `back-end/` | Paused Phase 6 API. The app does not use it. |
| `docs/` | Roadmap, architecture, and database |

## Stack

- UI: Expo, React Native, TypeScript, Expo Router
- Local database: expo-sqlite
- State: Zustand
- Validation: Zod
- API: Phase 6 code remains in `back-end/` and is paused. The app does not call it.

## Design

`docs/DESIGN.md` describes the current visual baseline. An explicitly approved redesign may replace it. The app supports system, light, and dark themes, and Arabic and English text. Appearance settings are stored on the device, outside the inventory database.

## Status

Phases 0–5 are implemented. Phase 6 is paused. Phases 7–16 are not started. SQLite remains the on-device source of truth. See `docs/ROADMAP.md`.

See `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/BACKEND.md`, `docs/DESIGN.md`, and `docs/DATABASE.md`.
