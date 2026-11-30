import { DatabaseError } from './errors';

export const SCHEMA_VERSION = 2;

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
