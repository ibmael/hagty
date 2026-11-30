# Roadmap

One phase at a time. Do not start the next phase without approval.

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Docs, Cursor rules, gitignore | Current |
| 1 | Expo app shell, TypeScript strict, Expo Router, theme tokens | Not started |
| 2 | SQLite schema, repositories, Zod models | Implemented. On-device Expo SQLite verification is still pending. |
| 3 | Inventory CRUD screens (items, quantities, locations) | Item screens, visual identity, location management, and the home dashboard are implemented. |
| 4 | Zustand stores wired to repositories | Implemented. SQLite remains the source of truth. |
| 5 | Search, filters, empty states, polish | Not started |
| 6 | ASP.NET Core Web API and optional sync | Not started. Approval required. Do not implement early. |

## Rules

- Local-first. The app must work with no backend.
- No extra dependencies unless a phase needs them.
- Do not install packages or write app code outside the approved phase.
