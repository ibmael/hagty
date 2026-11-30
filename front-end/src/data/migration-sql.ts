import { DatabaseError } from './errors';

export const SCHEMA_VERSION = 3;

export const DATABASE_NAME = 'hagty.db';

export const INITIAL_MIGRATION_SQL = `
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
`;

export const MIGRATION_V2_SQL = `
CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX idx_categories_name_unique ON categories(lower(trim(name)));

ALTER TABLE items ADD COLUMN category_id TEXT REFERENCES categories(id) ON DELETE SET NULL;

CREATE INDEX idx_items_category_id ON items(category_id);
`;

export const MIGRATION_V3_SQL = `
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
`;

export type MigrationPlan = 'current' | 'migrate';

export function planMigration(current: number): MigrationPlan {
  if (!Number.isInteger(current) || current < 0) {
    throw new DatabaseError(`Invalid database schema version ${String(current)}. The database was not modified.`);
  }

  if (current > SCHEMA_VERSION) {
    throw new DatabaseError(
      `Database schema version ${current} is newer than this app supports (${SCHEMA_VERSION}). The database was not modified.`,
    );
  }

  if (current === SCHEMA_VERSION) {
    return 'current';
  }

  if (current >= 0 && current < SCHEMA_VERSION) {
    return 'migrate';
  }

  throw new DatabaseError(
    `Unsupported database schema version ${current}. The database was not modified.`,
  );
}
