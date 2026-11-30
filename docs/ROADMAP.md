# Roadmap

One phase at a time. Do not start the next phase without approval.

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Docs, Cursor rules, gitignore | Implemented |
| 1 | Expo app shell, TypeScript strict, Expo Router, theme tokens | Implemented |
| 2 | SQLite schema, repositories, Zod models | Implemented. On-device Expo SQLite verification is still pending. |
| 3 | Inventory CRUD screens (items, quantities, locations) | Implemented. Item screens, visual identity, location management, and the home dashboard. |
| 4 | Zustand stores wired to repositories | Implemented. SQLite remains the source of truth. |
| 5 | Search, filters, empty states, polish | Implemented. Arabic and Latin search folding, location filters, and empty states. On-device visual checks are still pending. |
| 6 | ASP.NET Core Web API and optional sync | Not started. Approval required. Do not implement early. |

## Rules

- Local-first. The app must work with no backend.
- No extra dependencies unless a phase needs them.
- Do not install packages or write app code outside the approved phase.
