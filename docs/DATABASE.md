# Database

Phase 2 SQLite foundation for Hagty. The schema below is implemented in `front-end/src/data/`.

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
| Location | `expo-sqlite` default database directory on Android and iOS |
| Packages | `expo-sqlite` ~58.0.18, `expo-crypto` ~58.0.9, `zod` 4.6.7 |
| Git | The database file is runtime state. It is not committed. |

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

`initializeDatabase()` in `front-end/src/data/database.ts`:

1. On web, reject. The browser shell stays available and does not open a database.
2. On Android and iOS, open `hagty.db` once and reuse that connection.
3. If initialization is already running, wait for the same promise.
4. Set `PRAGMA foreign_keys = ON` and fail if it is not enabled.
5. Set `PRAGMA journal_mode = WAL` when the connection accepts it. If WAL fails, keep the file database.
6. Run `migrate()`.
7. If any step throws, close that connection without deleting `hagty.db`, clear the in-flight promise, and allow retry.
8. `getLocationRepository()` and `getItemRepository()` call `initializeDatabase()` before returning a repository.

`DatabaseGate` shows a dark loading state, a dark error state with Retry, and then the existing navigation. On web it shows a warning and still renders the Home screen.

## Platform limitation

Web does not load `expo-sqlite`. `database.web.ts` reports that storage is unavailable, and `database.native.ts` opens SQLite on Android and iOS. There is no in-memory fallback. Android and iOS are the supported database targets.

On-device Expo SQLite startup has not been executed in this environment. Schema checks and the Phase 3.1 repository and service checks run on Node.js `node:sqlite` against isolated databases, not `hagty.db`.

## Repositories

SQL stays in `front-end/src/data/`. Screens and components do not import `expo-sqlite`.

Repositories:

- Accept and return domain models, not raw rows.
- Map `snake_case` columns to `camelCase` fields.
- Use parameterized statements.
- Let foreign keys and checks fail visibly.
- Set `created_at` on insert. Item updates change `updated_at` and leave `created_at` unchanged.
- Use a transaction when one operation writes more than one statement.

`LocationRepository`: `create`, `findById`, `findAll`, `update`, `delete`.

`ItemRepository`: `create`, `findById`, `findAll`, `update`, `delete`, `search`.

`delete` on a location removes only that location. SQLite `ON DELETE SET NULL` clears `items.location_id`. The repository does not delete those items.

Lists and search use `ORDER BY created_at ASC, id ASC`. Search matches an item name with `LIKE`. The query and the stored name are folded the same way: ASCII case, common Latin accents, Arabic diacritics, alef variants, `ة`/`ه`, `ى`/`ي`, tatweel, and repeated spaces. `%`, `_`, and `\` stay literal. Blank search text applies no name filter. `locationId: null` returns items with no location. An omitted `locationId` does not filter by location. Folding does not change the stored text or the schema.

Services in `front-end/src/services/` validate input, create ids and UTC timestamps, and call repositories. Missing items and locations throw `ItemNotFoundError` or `LocationNotFoundError`. A missing location reference throws `InvalidLocationReferenceError`. Invalid input throws `InvalidInputError`. SQLite failures throw `DatabaseError` with a short message and the original error as `cause`.

Screens call these services through the Zustand inventory store for item and location list, create, update, delete, and search. They do not run SQL. Schema version stays 1.

`createId()` in `front-end/src/domain/id.ts` returns `expo-crypto` `randomUUID()`.

## Domain models

Types in `front-end/src/domain/` are inferred from the Zod schemas in `schemas.ts`.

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

Zod validates:

- UUID strings for ids.
- Non-empty trimmed `name` and `unit`.
- Finite `quantity >= 0`.
- ISO 8601 UTC timestamps.
- `locationId` as a UUID string or `null`.

## Folder structure

Implemented layout:

```
front-end/src/domain/
  location.ts
  item.ts
  schemas.ts
  id.ts
  errors.ts
  time.ts
front-end/src/services/
  item-service.ts
  location-service.ts
  input.ts
  runtime.ts
front-end/src/data/
  database.ts
  migrate.ts
  migration-sql.ts
  errors.ts
  repositories/location-repository.ts
  repositories/item-repository.ts
front-end/src/components/DatabaseGate.tsx
```

`database.ts` opens the connection and applies pragmas. `migrate.ts` runs versioned SQL. Repositories are the only callers of table SQL. `front-end/scripts/verify-database.ts` checks that SQL with Node.js `node:sqlite`.

## Schema version 2

Version 1 (`locations`, `items`) is preserved. Version 2 adds `categories`, a unique case-insensitive trimmed-name index on `categories`, and a nullable `category_id` column on `items` with `ON DELETE SET NULL`.

### categories

| Column | SQLite type | Constraints |
| --- | --- | --- |
| id | TEXT | PRIMARY KEY NOT NULL |
| name | TEXT | NOT NULL, non-empty, unique ignoring case and surrounding whitespace |
| created_at | TEXT | NOT NULL |

### items (version 2 addition)

| Column | SQLite type | Constraints |
| --- | --- | --- |
| category_id | TEXT | NULL allowed, foreign key to `categories.id` (`ON DELETE SET NULL`) |

```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX idx_categories_name_unique ON categories(lower(trim(name)));

ALTER TABLE items ADD COLUMN category_id TEXT REFERENCES categories(id) ON DELETE SET NULL;

CREATE INDEX idx_items_category_id ON items(category_id);
```

- Deleting a category sets `items.category_id` to null. It does not delete items.
- Category names are unique ignoring case and surrounding whitespace (`lower(trim(name))`).

## Schema version 3

Version 3 adds `inventory_transactions` to record consumption and restock atomically with item quantity updates, while supporting future receipt imports and undo.

### inventory_transactions

| Column | SQLite type | Constraints |
| --- | --- | --- |
| id | TEXT | PRIMARY KEY NOT NULL |
| item_id | TEXT | NOT NULL, foreign key to `items.id` (`ON DELETE CASCADE`) |
| transaction_type | TEXT | NOT NULL, `'consume' \| 'restock' \| 'receipt_import' \| 'undo'` |
| quantity_change | REAL | NOT NULL, `CHECK (quantity_change != 0)` |
| previous_quantity | REAL | NOT NULL, `CHECK (previous_quantity >= 0)` |
| resulting_quantity | REAL | NOT NULL, `CHECK (resulting_quantity >= 0)` |
| note | TEXT | NULL allowed |
| created_at | TEXT | NOT NULL |

```sql
CREATE TABLE inventory_transactions (
  id TEXT PRIMARY KEY NOT NULL,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('consume', 'restock', 'receipt_import', 'undo')),
  quantity_change REAL NOT NULL CHECK (quantity_change != 0),
  previous_quantity REAL NOT NULL CHECK (previous_quantity >= 0),
  resulting_quantity REAL NOT NULL CHECK (resulting_quantity >= 0),
  note TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_inventory_transactions_item_id ON inventory_transactions(item_id);
CREATE INDEX idx_inventory_transactions_created_at ON inventory_transactions(created_at DESC);
```

## Out of scope for schema version 3

Schema version 3 stores locations, categories, items, consumption transactions, and restock transactions. Activity history UI, undo, receipt import, expiry, low stock, shopping lists, expenses, barcodes, images, and notifications are later phases. Authentication and cloud sync are paused with Phase 6 and are not part of this schema.

## Extensibility

A later migration can add columns or tables without changing version 1. Existing rows stay. New optional columns need defaults or nulls so current items and locations remain valid.
