# Database

Phase 2 design for Hagty’s offline database. This document is the schema source of truth. SQLite is not implemented yet.

The phone is the source of truth. There is no sync, account, or consumption history in this schema.

## Objectives

- Store locations and inventory items on device.
- Keep SQL inside repositories.
- Version the schema with `PRAGMA user_version`.
- Preserve existing rows. Migrations are additive and transactional.
- Do not reset or delete the database to recover from a migration error.

## File

| Item | Decision |
| --- | --- |
| Engine | SQLite through `expo-sqlite` |
| File name | `hagty.db` |
| Location | `expo-sqlite` default database directory on the device |
| Git | The database file is runtime state. It is not created or committed by this design. |

`hagty.db` is the proposed file name for Phase 2.2.

## Schema version 1

### locations

| Column | SQLite type | Constraints |
| --- | --- | --- |
| id | TEXT | PRIMARY KEY NOT NULL |
| name | TEXT | NOT NULL, non-empty |
| created_at | TEXT | NOT NULL |

### items

| Column | SQLite type | Constraints |
| --- | --- | --- |
| id | TEXT | PRIMARY KEY NOT NULL |
| name | TEXT | NOT NULL, non-empty |
| quantity | REAL | NOT NULL, `CHECK (quantity >= 0)` |
| unit | TEXT | NOT NULL, non-empty |
| location_id | TEXT | NULL allowed, foreign key to `locations.id` |
| created_at | TEXT | NOT NULL |
| updated_at | TEXT | NOT NULL |

## DDL

```sql
CREATE TABLE locations (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  created_at TEXT NOT NULL
);

CREATE TABLE items (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  quantity REAL NOT NULL CHECK (quantity >= 0),
  unit TEXT NOT NULL CHECK (length(trim(unit)) > 0),
  location_id TEXT REFERENCES locations(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_items_location_id ON items(location_id);
```

`PRAGMA foreign_keys = ON` is required on every connection. SQLite does not enforce foreign keys unless that pragma is set.

Non-empty text is `length(trim(value)) > 0`, so whitespace-only values fail the check.

## Relationships

```mermaid
erDiagram
  locations ||--o{ items : "holds assigned items"
  locations {
    TEXT id PK
    TEXT name
    TEXT created_at
  }
  items {
    TEXT id PK
    TEXT name
    REAL quantity
    TEXT unit
    TEXT location_id FK
    TEXT created_at
    TEXT updated_at
  }
```

- One location has many items.
- An item has one location, or `location_id` is null.
- Deleting a location sets `items.location_id` to null. It does not delete items.
- Deleting an item deletes that row only.
- Location ids are not updated. There is no `ON UPDATE` action.

## Constraints and indexes

- Primary keys: `locations.id`, `items.id`.
- `items.location_id` references `locations.id` with `ON DELETE SET NULL`.
- `items.quantity >= 0`.
- `locations.name`, `items.name`, and `items.unit` cannot be empty or whitespace-only.
- Index: `idx_items_location_id` on `items.location_id`.
- Names are not unique. Two locations or two items may share a name.
- No trigger updates `items.updated_at`. The repository writes it.

## Data types

| Concern | Convention |
| --- | --- |
| Identifiers | UUID v4 stored as TEXT. Generated in application code, not by SQLite. |
| Timestamps | ISO 8601 UTC strings, for example `2026-11-30T14:43:00.000Z`. |
| Quantity | Non-negative finite number. Decimals are allowed. Stored as REAL. |
| Unit | Free text. Not an enum. |
| Nullable location | SQL NULL. Domain type uses `string \| null`. |

SQLite `CHECK (quantity >= 0)` does not reliably reject `NaN` or `Infinity`, because a CHECK fails only when the expression is false, and those comparisons are not false. Zod validation must reject non-finite quantities before insert or update.

## Migrations

- New databases have `PRAGMA user_version = 0`.
- Target version for this schema is `1`.
- Before any migration, set `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` outside the migration transaction. `foreign_keys` cannot be enabled inside a transaction.
- Apply each pending version inside its own transaction, in order.
- After version 1 DDL succeeds, set `PRAGMA user_version = 1` in that same transaction.
- If `user_version` is already `>= 1`, skip version 1.
- Later versions append a new migration. Do not edit a migration that has shipped.
- Do not drop the database, do not use destructive resets, and do not silently ignore a failed migration.

Adding a future migration:

1. Add the next integer version and its SQL.
2. Run it only when `user_version` equals the previous version.
3. Set `user_version` to the new version at the end of the same transaction.
4. Update this document in the same change.

## Initialization

Phase 2.2 owns this flow. It is not implemented.

1. Open `hagty.db` once and reuse that connection.
2. If initialization is already running, wait for the same promise.
3. Enable foreign keys.
4. Enable WAL when the connection accepts it.
5. Read `user_version` and run pending migrations.
6. Expose repositories only after initialization resolves.
7. If initialization throws, surface the error. Do not continue with an unready database.

On Android and iOS, `expo-sqlite` stores the file in its default database directory.

On web, Expo SDK 58 `expo-sqlite` uses a WebAssembly build. It needs a Metro config that serves `.wasm`, plus `Cross-Origin-Embedder-Policy` and `Cross-Origin-Opener-Policy` so `SharedArrayBuffer` is available. Phase 2.2 must confirm that path. It must not replace a failed web open with an in-memory database.

## Repositories

SQL stays in `front-end/src/data/`. Screens and components do not import `expo-sqlite`.

Repositories:

- Accept and return domain models, not raw rows.
- Map `snake_case` columns to `camelCase` fields.
- Use parameterized statements.
- Let foreign keys and checks fail visibly.
- Set `created_at` on insert. Set `updated_at` on item insert and item update.
- Use a transaction when one operation writes more than one statement.

`LocationRepository` is responsible for creating, reading, renaming, listing, and deleting locations.

`ItemRepository` is responsible for creating, reading, listing, updating, and deleting items, including list-by-location.

Business rules beyond these constraints, including inventory screens, belong to later phases. Zustand is Phase 4.

## Domain models

Proposed types for `front-end/src/domain/`. These files are not created yet.

```ts
export type Location = {
  id: string;
  name: string;
  createdAt: string;
};

export type Item = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  locationId: string | null;
  createdAt: string;
  updatedAt: string;
};
```

Persistence rows keep the column names: `location_id`, `created_at`, `updated_at`.

Zod is the planned validator at the domain boundary. It is not installed. Phase 2.2 should add it and validate:

- UUID strings for ids.
- Non-empty trimmed `name` and `unit`.
- Finite `quantity >= 0`.
- ISO 8601 UTC timestamps.
- `locationId` as a UUID string or `null`.

## Folder structure

Existing UI and theme folders stay as they are. Phase 2.2 adds:

```
front-end/src/domain/
  location.ts
  item.ts
  schemas.ts
front-end/src/data/
  database.ts
  migrate.ts
  repositories/location-repository.ts
  repositories/item-repository.ts
```

`database.ts` opens the connection and applies pragmas. `migrate.ts` runs versioned SQL. Repositories are the only callers of SQL.

## Out of scope

No tables or columns for consumption history, undo, expiration, categories, shopping lists, authentication, cloud sync, or user accounts.

## Extensibility

A later migration can add columns or tables without changing version 1. Existing rows stay. New optional columns need defaults or nulls so current items and locations remain valid.
