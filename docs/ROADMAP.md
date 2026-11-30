# Roadmap

Hagty is a personal, offline-first home management app for a single user. SQLite on the device is the source of truth. Authentication, accounts, the backend, and cloud sync are deferred.

One phase at a time. Do not start the next phase without approval.

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Docs, Cursor rules, gitignore | Implemented |
| 1 | Expo app shell, TypeScript strict, Expo Router, theme tokens | Implemented |
| 2 | SQLite schema, repositories, Zod models | Implemented. On-device Expo SQLite verification is still pending. |
| 3 | Inventory CRUD screens (items, quantities, locations) | Implemented. Item screens, visual identity, location management, and the home dashboard. |
| 4 | Zustand stores wired to repositories | Implemented. SQLite remains the source of truth. |
| 5 | Search, filters, empty states, polish | Implemented. Arabic and Latin search folding, location filters, and empty states. On-device visual checks are still pending. |
| 6 | ASP.NET Core Web API, accounts, and optional sync | Paused. Existing `back-end/` code stays. Do not continue it unless this phase is explicitly resumed. |
| 7 | Categories, consumption, restock, activity history, and undo | In progress. Phases 7.1 (Categories), 7.2 (Consumption), and 7.3 (Restock) implemented; history and undo not started. |
| 8 | Receipt scanning, OCR, editable receipt review, duplicate detection, inventory import, and receipt history | Not started |
| 9 | Expiry tracking and low stock | Not started |
| 10 | Shopping lists | Not started |
| 11 | Expense tracking and spending analytics | Not started |
| 12 | Barcode scanning and product images | Not started |
| 13 | Arabic/English localization and local notifications | Not started |
| 14 | Local backup and restore | Not started |
| 15 | Complete UI/UX redesign and branding | Not started. The current visual identity stays a replaceable baseline until this phase is approved. |
| 16 | Final testing and Android APK release | Not started |

## Phase 6

Paused. The phone does not need an account. `back-end/` still contains the Phase 6.2 authentication API. Leave that code in place. Do not add inventory tables, sync, or an app client for it unless Phase 6 is resumed. See `docs/BACKEND.md`.

| Step | Scope | Status |
| --- | --- | --- |
| 6.1 | Backend architecture | Paused. The written architecture remains for a later resume. |
| 6.2 | Identity, JWT, refresh tokens, health, OpenAPI | Implemented and paused. PostgreSQL integration was not run. |
| 6.3 | Inventory tables and REST | Not started |
| 6.4 | Idempotent sync and server versions | Not started |
| 6.5 | Optional Expo sync client | Not started |
| 6.6 | Rate limits, revocation operations, backups | Not started |

## Phase 8

Receipt capture prefers on-device OCR. It must read Arabic and English receipts and accept more than one currency. The user reviews and edits the parsed receipt, including duplicates, before anything is saved. Saving can import lines into inventory and keep a receipt history.

## Rules

- Offline-first and single-user. The app must work with no account and no backend.
- No extra dependencies unless the approved phase needs them.
- Do not install packages or write app code outside the approved phase.
- Do not resume Phase 6, or start Phases 7–16, without explicit approval.
