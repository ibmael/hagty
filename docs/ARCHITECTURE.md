# Architecture

Offline-first home management for one person. SQLite on the phone is the source of truth. Authentication, accounts, and cloud sync are paused.

## Layers

```
UI (screens, components)
  -> business logic (use cases, Zustand)
    -> data access (repositories)
      -> expo-sqlite
```

- UI renders and collects input. It does not talk to SQLite.
- Business logic validates with Zod and updates Zustand.
- Repositories own SQL and map rows to domain types.
- The Phase 2 schema, Phase 3.1 services, Phase 3.2 item screens, and Phase 3.3 location screens and home dashboard are implemented. See `docs/DATABASE.md` and `docs/DESIGN.md`.
- Phase 6 is paused. The app does not call the API and has no sync client.

## Frontend (`front-end/`)

Current app layout. The inventory store is wired to the existing services:

```
front-end/
  app/                 Expo Router screens
  src/components/      presentational UI
  src/theme/           design tokens
  src/domain/          location and item models, Zod schemas, errors
  src/services/        inventory and location use cases
  src/data/            sqlite connection, migrations, repositories
  src/state/           Zustand inventory store
```

## Inventory UI

Screens read and write through `useInventoryStore`. The store reloads items and locations from the services after each change. Search still calls the item service. Screens do not use SQL.

| Route | Screen |
| --- | --- |
| `/` | Home dashboard |
| `/settings` | Appearance: system, light, or dark |
| `/inventory` | Item list, search, and location filters |
| `/inventory/new` | Add item |
| `/inventory/[id]` | Item details and delete |
| `/inventory/[id]/edit` | Edit item |
| `/locations` | Location list with item counts |
| `/locations/new` | Add location |
| `/locations/[id]` | Location details, items, and delete |
| `/locations/[id]/edit` | Rename location |

The Inventory and Locations tabs each own a stack, so create, details, and edit are not extra tabs. Lists reload when they gain focus. Search requests ignore older responses. Item search folds Arabic and Latin text in the query, then SQLite still applies `LIKE`. The inventory summary uses the unfiltered item list. A removed location filter returns to All. Web shows that local storage is unavailable and does not open the database.

Theme, type, icons, motion, and splash behavior are documented in `docs/DESIGN.md`. Screens read colors from `useTheme()`. The theme preference is stored with AsyncStorage and does not change the SQLite schema.

## Backend (`back-end/`)

Phase 6 is paused. The existing authentication API remains in `back-end/` and is documented in `docs/BACKEND.md`. Do not extend it unless Phase 6 is resumed. The Expo app uses SQLite only.
