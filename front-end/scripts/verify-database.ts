/**
 * Generic Node.js SQLite checks for the approved Hagty schema.
 * This does not open hagty.db and does not run expo-sqlite.
 */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import {
  categorySchema,
  consumeItemInputSchema,
  inventoryTransactionSchema,
  itemSchema,
  locationSchema,
  quantitySchema,
  uuidSchema,
} from '../src/domain/schemas.ts';
import { migrate, type Queryable } from '../src/data/migrate.ts';
import { INITIAL_MIGRATION_SQL, MIGRATION_V2_SQL, SCHEMA_VERSION, planMigration } from '../src/data/migration-sql.ts';

const locationId = '550e8400-e29b-41d4-a716-446655440000';
const itemId = '550e8400-e29b-41d4-a716-446655440001';
const categoryId = '550e8400-e29b-41d4-a716-446655440010';
const transactionId = '550e8400-e29b-41d4-a716-446655440020';
const timestamp = '2026-11-30T14:43:00.000Z';

function wrap(db: DatabaseSync): Queryable {
  return {
    async getFirstAsync<T>(source: string, ...params: readonly (string | number | null)[]) {
      const row = db.prepare(source).get(...params);
      return (row as T | undefined) ?? null;
    },
    async execAsync(source: string) {
      db.exec(source);
    },
    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

function tableNames(db: DatabaseSync): string[] {
  return db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    .all()
    .map((row) => (row as { name: string }).name);
}

async function migratedDatabase(): Promise<DatabaseSync> {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  await migrate(wrap(db));
  return db;
}

function expectSqlFailure(db: DatabaseSync, sql: string, params: readonly (string | number | null)[] = []): void {
  assert.throws(() => {
    db.prepare(sql).run(...params);
  });
}

planMigration(1);
assert.equal(planMigration(0), 'migrate');
assert.equal(planMigration(1), 'migrate');
assert.equal(planMigration(2), 'migrate');
assert.equal(planMigration(SCHEMA_VERSION), 'current');
assert.throws(() => planMigration(SCHEMA_VERSION + 1), /newer than this app supports/);
assert.throws(() => planMigration(-1), /Invalid database schema version/);

const fresh = await migratedDatabase();
const version = fresh.prepare('PRAGMA user_version').get() as { user_version: number };
assert.equal(version.user_version, SCHEMA_VERSION);
assert.deepEqual(tableNames(fresh), ['categories', 'inventory_transactions', 'items', 'locations']);
const index = fresh
  .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_items_location_id'")
  .get() as { name: string } | undefined;
assert.equal(index?.name, 'idx_items_location_id');
const categoryIndex = fresh
  .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_items_category_id'")
  .get() as { name: string } | undefined;
assert.equal(categoryIndex?.name, 'idx_items_category_id');
const txItemIndex = fresh
  .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_inventory_transactions_item_id'")
  .get() as { name: string } | undefined;
assert.equal(txItemIndex?.name, 'idx_inventory_transactions_item_id');
await migrate(wrap(fresh));
assert.equal((fresh.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, SCHEMA_VERSION);

// Upgrade from v1 to v3 preserves existing data.
const v1Db = new DatabaseSync(':memory:');
v1Db.exec('PRAGMA foreign_keys = ON');
v1Db.exec(INITIAL_MIGRATION_SQL);
v1Db.exec('PRAGMA user_version = 1');
v1Db.prepare('INSERT INTO locations (id, name, created_at) VALUES (?, ?, ?)').run(locationId, 'Pantry', timestamp);
v1Db.prepare(
  'INSERT INTO items (id, name, quantity, unit, location_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
).run(itemId, 'Rice', 2, 'kg', locationId, timestamp, timestamp);
await migrate(wrap(v1Db));
assert.equal((v1Db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, 3);
assert.deepEqual(tableNames(v1Db), ['categories', 'inventory_transactions', 'items', 'locations']);
const upgradedItem = v1Db
  .prepare('SELECT id, name, location_id, category_id FROM items WHERE id = ?')
  .get(itemId) as { id: string; name: string; location_id: string | null; category_id: string | null };
assert.equal(upgradedItem.name, 'Rice');
assert.equal(upgradedItem.location_id, locationId);
assert.equal(upgradedItem.category_id, null);

// Upgrade from v2 to v3 preserves existing categories, locations, and items.
const v2Db = new DatabaseSync(':memory:');
v2Db.exec('PRAGMA foreign_keys = ON');
v2Db.exec(INITIAL_MIGRATION_SQL);
v2Db.exec(MIGRATION_V2_SQL);
v2Db.exec('PRAGMA user_version = 2');
v2Db.prepare('INSERT INTO locations (id, name, created_at) VALUES (?, ?, ?)').run(locationId, 'Pantry', timestamp);
v2Db.prepare('INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)').run(categoryId, 'Grains', timestamp);
v2Db.prepare(
  'INSERT INTO items (id, name, quantity, unit, location_id, category_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
).run(itemId, 'Rice', 2, 'kg', locationId, categoryId, timestamp, timestamp);
await migrate(wrap(v2Db));
assert.equal((v2Db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version, 3);
const v2Item = v2Db
  .prepare('SELECT id, name, location_id, category_id FROM items WHERE id = ?')
  .get(itemId) as { id: string; name: string; location_id: string | null; category_id: string | null };
assert.equal(v2Item.category_id, categoryId);

const newer = new DatabaseSync(':memory:');
newer.exec(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`);
await assert.rejects(migrate(wrap(newer)), /newer than this app supports/);
assert.deepEqual(tableNames(newer), []);

const partial = new DatabaseSync(':memory:');
partial.exec('PRAGMA foreign_keys = ON');
partial.exec('BEGIN');
let rolledBack = false;
try {
  partial.exec(INITIAL_MIGRATION_SQL);
  partial.prepare('INSERT INTO items (id, name, quantity, unit, location_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    itemId,
    'Rice',
    -1,
    'kg',
    null,
    timestamp,
    timestamp,
  );
  partial.exec('COMMIT');
} catch {
  partial.exec('ROLLBACK');
  rolledBack = true;
}
assert.equal(rolledBack, true);
assert.deepEqual(tableNames(partial), []);

const failing: Queryable = {
  async getFirstAsync() {
    return { user_version: 0 };
  },
  async execAsync(source: string) {
    if (source.includes('CREATE TABLE items')) {
      throw new Error('migration statement failed');
    }
  },
  async withTransactionAsync(task) {
    try {
      await task();
      throw new Error('transaction committed after a failed statement');
    } catch (error) {
      if (error instanceof Error && error.message === 'transaction committed after a failed statement') {
        throw error;
      }
      throw error;
    }
  },
};
await assert.rejects(migrate(failing), /migration statement failed/);

const db = await migratedDatabase();
db.prepare('INSERT INTO locations (id, name, created_at) VALUES (?, ?, ?)').run(locationId, 'Pantry', timestamp);
db.prepare('INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)').run(categoryId, 'Grains', timestamp);
db.prepare(
  'INSERT INTO items (id, name, quantity, unit, location_id, category_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
).run(itemId, 'Rice', 1.5, 'kg', locationId, categoryId, timestamp, timestamp);

expectSqlFailure(
  db,
  'INSERT INTO items (id, name, quantity, unit, location_id, category_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ['550e8400-e29b-41d4-a716-446655440002', 'Bad', -1, 'kg', null, null, timestamp, timestamp],
);
expectSqlFailure(
  db,
  'INSERT INTO items (id, name, quantity, unit, location_id, category_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ['550e8400-e29b-41d4-a716-446655440003', 'Orphan', 1, 'kg', '550e8400-e29b-41d4-a716-446655440099', null, timestamp, timestamp],
);
expectSqlFailure(
  db,
  'INSERT INTO items (id, name, quantity, unit, location_id, category_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ['550e8400-e29b-41d4-a716-446655440005', 'OrphanCat', 1, 'kg', null, '550e8400-e29b-41d4-a716-446655440099', timestamp, timestamp],
);
expectSqlFailure(db, 'INSERT INTO locations (id, name, created_at) VALUES (?, ?, ?)', [
  '550e8400-e29b-41d4-a716-446655440004',
  '   ',
  timestamp,
]);
expectSqlFailure(db, 'INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)', [
  '550e8400-e29b-41d4-a716-446655440011',
  '   ',
  timestamp,
]);
expectSqlFailure(db, 'INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)', [
  '550e8400-e29b-41d4-a716-446655440012',
  '  grains  ',
  timestamp,
]);

db.prepare('DELETE FROM locations WHERE id = ?').run(locationId);
db.prepare('DELETE FROM categories WHERE id = ?').run(categoryId);
const item = db
  .prepare('SELECT location_id, category_id FROM items WHERE id = ?')
  .get(itemId) as { location_id: string | null; category_id: string | null };
assert.equal(item.location_id, null);
assert.equal(item.category_id, null);
assert.equal((db.prepare('SELECT count(*) AS count FROM locations').get() as { count: number }).count, 0);
assert.equal((db.prepare('SELECT count(*) AS count FROM categories').get() as { count: number }).count, 0);

assert.equal(uuidSchema.safeParse('not-a-uuid').success, false);
assert.equal(quantitySchema.safeParse(Number.NaN).success, false);
assert.equal(quantitySchema.safeParse(Number.POSITIVE_INFINITY).success, false);
assert.equal(quantitySchema.safeParse(-0.1).success, false);
assert.equal(quantitySchema.safeParse(0).success, true);
assert.equal(locationSchema.safeParse({ id: locationId, name: '  Pantry  ', createdAt: timestamp }).data?.name, 'Pantry');
assert.equal(locationSchema.safeParse({ id: locationId, name: '   ', createdAt: timestamp }).success, false);
assert.equal(categorySchema.safeParse({ id: categoryId, name: '  Grains  ', createdAt: timestamp }).data?.name, 'Grains');
assert.equal(categorySchema.safeParse({ id: categoryId, name: '   ', createdAt: timestamp }).success, false);
assert.equal(
  itemSchema.safeParse({
    id: itemId,
    name: 'Rice',
    quantity: 1.5,
    unit: 'kg',
    locationId: null,
    categoryId: null,
    createdAt: timestamp,
    updatedAt: '2026-11-30T14:43:00.000+02:00',
  }).success,
  false,
);

expectSqlFailure(
  db,
  'INSERT INTO inventory_transactions (id, item_id, transaction_type, quantity_change, previous_quantity, resulting_quantity, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  [transactionId, itemId, 'invalid', -1, 1.5, 0.5, null, timestamp],
);
expectSqlFailure(
  db,
  'INSERT INTO inventory_transactions (id, item_id, transaction_type, quantity_change, previous_quantity, resulting_quantity, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  [transactionId, itemId, 'consume', 0, 1.5, 1.5, null, timestamp],
);
expectSqlFailure(
  db,
  'INSERT INTO inventory_transactions (id, item_id, transaction_type, quantity_change, previous_quantity, resulting_quantity, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  [transactionId, itemId, 'consume', -2, 1.5, -0.5, null, timestamp],
);

assert.equal(consumeItemInputSchema.safeParse({ quantity: 0 }).success, false);
assert.equal(consumeItemInputSchema.safeParse({ quantity: -1 }).success, false);
assert.equal(consumeItemInputSchema.safeParse({ quantity: Number.NaN }).success, false);
assert.equal(consumeItemInputSchema.safeParse({ quantity: 0.5, note: '   ' }).data?.note, null);
assert.equal(consumeItemInputSchema.safeParse({ quantity: 0.5, note: '  Dinner  ' }).data?.note, 'Dinner');
assert.equal(
  inventoryTransactionSchema.safeParse({
    id: transactionId,
    itemId,
    transactionType: 'consume',
    quantityChange: -0.5,
    previousQuantity: 1.5,
    resultingQuantity: 1,
    note: null,
    createdAt: timestamp,
  }).success,
  true,
);

console.log('Generic Node SQLite and Zod checks passed. expo-sqlite was not executed.');
