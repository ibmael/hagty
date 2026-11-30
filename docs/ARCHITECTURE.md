# Architecture

Local-first. The phone is the source of truth until Phase 6 is approved.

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
- ASP.NET Core is out of scope until Phase 6. No sync client before then.

## Frontend (`front-end/`)

Planned layout once Phase 1 starts:

```
front-end/
  app/            Expo Router screens
  src/components/ presentational UI
  src/theme/      color tokens
  src/domain/     types and Zod schemas
  src/data/       sqlite and repositories
  src/state/      Zustand stores
```

TypeScript strict mode. Theme tokens:

- Background `#101412`
- Surface `#191F1C`
- Card `#222B26`
- Primary `#36C98F`
- Secondary `#1E8E65`
- Text `#F4F7F5`
- Muted `#929D96`
- Danger `#F07171`
- Warning `#F3B95F`

## Backend (`back-end/`)

Empty until Phase 6. ASP.NET Core Web API only, and only after explicit approval.
