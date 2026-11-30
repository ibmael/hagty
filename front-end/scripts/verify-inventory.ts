import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { migrate, type Queryable } from '../src/data/migrate.ts';
import { createCategoryRepository } from '../src/data/repositories/category-repository.ts';
import { createItemRepository } from '../src/data/repositories/item-repository.ts';
import { createLocationRepository } from '../src/data/repositories/location-repository.ts';
import { createTransactionRepository } from '../src/data/repositories/transaction-repository.ts';
import type { SqlBind, SqlClient } from '../src/data/sql-client.ts';
import {
  CategoryNotFoundError,
  DuplicateCategoryError,
  InsufficientStockError,
  InvalidCategoryReferenceError,
  InvalidInputError,
  InvalidLocationReferenceError,
  ItemNotFoundError,
  LocationNotFoundError,
} from '../src/domain/errors.ts';
import { parseQuantityInput } from '../src/inventory/quantity.ts';
import { createCategoryService } from '../src/services/category-service.ts';
import { createConsumptionService } from '../src/services/consumption-service.ts';
import { createItemService } from '../src/services/item-service.ts';
import { createLocationService } from '../src/services/location-service.ts';
import { createRestockService } from '../src/services/restock-service.ts';

assert.equal(parseQuantityInput('0'), 0);
assert.equal(parseQuantityInput('1.5'), 1.5);
assert.equal(parseQuantityInput('.5'), 0.5);
assert.equal(Number.isNaN(parseQuantityInput('')), true);
assert.equal(Number.isNaN(parseQuantityInput('-1')), true);
assert.equal(Number.isNaN(parseQuantityInput('1.2.3')), true);

const createdAt = '2026-11-30T14:43:00.000Z';
const updatedAt = '2026-11-30T15:10:00.000Z';

function client(db: DatabaseSync): SqlClient & Queryable {
  return {
    async getFirstAsync<T>(source: string, ...params: SqlBind[]) {
      const row = db.prepare(source).get(...params);
      return (row as T | undefined) ?? null;
    },
    async getAllAsync<T>(source: string, ...params: SqlBind[]) {
      return db.prepare(source).all(...params) as T[];
    },
    async runAsync(source: string, ...params: SqlBind[]) {
      const result = db.prepare(source).run(...params);
      return { changes: Number(result.changes) };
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

function openDatabase(path = ':memory:'): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');
  return db;
}

async function setup(path?: string) {
  const db = openDatabase(path);
  const sql = client(db);
  await migrate(sql);
  const locations = createLocationRepository(sql);
  const categories = createCategoryRepository(sql);
  const items = createItemRepository(sql);
  const transactions = createTransactionRepository(sql);
  const times = [createdAt, createdAt, createdAt, createdAt, createdAt, updatedAt];
  let tick = 0;
  const now = () => {
    const value = times[tick] ?? updatedAt;
    tick += 1;
    return value;
  };
  let sequence = 0;
  const createId = () => `550e8400-e29b-41d4-a716-${String(++sequence).padStart(12, '0')}`;
  return {
    db,
    items: createItemService({ items, locations, categories, createId, now }),
    locations: createLocationService({ locations, createId, now }),
    categories: createCategoryService({ categories, createId, now }),
    consumption: createConsumptionService({ transactions, createId, now }),
    restock: createRestockService({ transactions, createId, now }),
    itemRepository: items,
    transactionRepository: transactions,
  };
}

const app = await setup();
const pantry = await app.locations.createLocation({ name: '  Pantry  ' });
const fridge = await app.locations.createLocation({ name: 'Fridge' });
const duplicate = await app.locations.createLocation({ name: 'Pantry' });
assert.equal(pantry.name, 'Pantry');
assert.equal(duplicate.name, 'Pantry');
assert.notEqual(pantry.id, duplicate.id);
assert.equal(pantry.createdAt, createdAt);

const rice = await app.items.createItem({ name: ' Rice ', quantity: 1.5, unit: ' kg ', locationId: pantry.id });
const zero = await app.items.createItem({ name: 'Salt', quantity: 0, unit: 'g', locationId: null });
assert.equal(rice.name, 'Rice');
assert.equal(rice.unit, 'kg');
assert.equal(rice.quantity, 1.5);
assert.equal(rice.createdAt, createdAt);
assert.equal(rice.updatedAt, createdAt);
assert.equal(zero.locationId, null);

const listed = await app.items.listItems();
assert.deepEqual(listed.map((item) => item.name), ['Rice', 'Salt']);
assert.deepEqual((await app.itemRepository.findAll()).map((item) => item.id), listed.map((item) => item.id));

const renamed = await app.locations.updateLocation(pantry.id, { name: '  Main pantry ' });
assert.equal(renamed.id, pantry.id);
assert.equal(renamed.createdAt, pantry.createdAt);
assert.equal(renamed.name, 'Main pantry');

const changed = await app.items.updateItem(rice.id, { quantity: 2, locationId: fridge.id });
assert.equal(changed.createdAt, rice.createdAt);
assert.equal(changed.updatedAt, updatedAt);
assert.equal(changed.locationId, fridge.id);
assert.equal(changed.name, 'Rice');

const percent = await app.items.createItem({ name: '100%', quantity: 1, unit: 'bag', locationId: null });
const other = await app.items.createItem({ name: '100X', quantity: 1, unit: 'bag', locationId: null });
const found = await app.items.searchItems({ search: '  rice  ' });
assert.deepEqual(found.map((item) => item.id), [rice.id]);
const unassigned = await app.items.searchItems({ locationId: null });
assert.deepEqual(
  unassigned.map((item) => item.name),
  ['Salt', '100%', '100X'],
);
const inFridge = await app.items.searchItems({ search: '', locationId: fridge.id });
assert.deepEqual(inFridge.map((item) => item.id), [rice.id]);
const literalPercent = await app.items.searchItems({ search: '100%' });
assert.deepEqual(literalPercent.map((item) => item.id), [percent.id]);
assert.equal(other.name, '100X');
assert.deepEqual((await app.items.searchItems({ search: 'RICE' })).map((item) => item.id), [rice.id]);

const kitchen = await app.locations.createLocation({ name: 'مطبخ' });
const arabicRice = await app.items.createItem({ name: 'أَرْز', quantity: 1, unit: 'كجم', locationId: kitchen.id });
const water = await app.items.createItem({ name: 'مياه', quantity: 1, unit: 'لتر', locationId: kitchen.id });
const cafe = await app.items.createItem({ name: 'Café', quantity: 1, unit: 'cup', locationId: kitchen.id });
const oil = await app.items.createItem({ name: 'Olive  oil', quantity: 1, unit: 'bottle', locationId: kitchen.id });
assert.deepEqual((await app.items.searchItems({ search: 'ارز' })).map((item) => item.id), [arabicRice.id]);
assert.deepEqual((await app.items.searchItems({ search: 'أرز' })).map((item) => item.id), [arabicRice.id]);
assert.deepEqual((await app.items.searchItems({ search: 'مياة' })).map((item) => item.id), [water.id]);
assert.deepEqual((await app.items.searchItems({ search: 'CAFE' })).map((item) => item.id), [cafe.id]);
assert.deepEqual((await app.items.searchItems({ search: 'olive oil' })).map((item) => item.id), [oil.id]);
assert.deepEqual((await app.items.searchItems({ search: 'ارز', locationId: fridge.id })).map((item) => item.id), []);
assert.deepEqual((await app.items.searchItems({ search: 'ارز', locationId: kitchen.id })).map((item) => item.id), [arabicRice.id]);

await app.locations.deleteLocation(fridge.id);
const kept = await app.items.getItem(rice.id);
assert.equal(kept.locationId, null);
assert.equal(await app.locations.listLocations().then((rows) => rows.some((row) => row.id === fridge.id)), false);

await app.items.deleteItem(zero.id);
await assert.rejects(app.items.getItem(zero.id), ItemNotFoundError);
await assert.rejects(app.items.deleteItem(zero.id), ItemNotFoundError);
await assert.rejects(app.items.updateItem(zero.id, { quantity: 1 }), ItemNotFoundError);
await assert.rejects(app.locations.deleteLocation(fridge.id), LocationNotFoundError);
await assert.rejects(app.locations.updateLocation(fridge.id, { name: 'Again' }), LocationNotFoundError);

await assert.rejects(app.items.createItem({ name: 'Bad', quantity: -1, unit: 'kg' }), InvalidInputError);
await assert.rejects(app.items.createItem({ name: 'Bad', quantity: Number.NaN, unit: 'kg' }), InvalidInputError);
await assert.rejects(
  app.items.createItem({ name: 'Bad', quantity: Number.POSITIVE_INFINITY, unit: 'kg' }),
  InvalidInputError,
);
await assert.rejects(app.items.createItem({ name: '   ', quantity: 1, unit: 'kg' }), InvalidInputError);
await assert.rejects(app.items.createItem({ name: 'Ok', quantity: 1, unit: '   ' }), InvalidInputError);
await assert.rejects(app.items.updateItem(rice.id, {}), InvalidInputError);
await assert.rejects(app.locations.createLocation({ name: '' }), InvalidInputError);
await assert.rejects(app.locations.updateLocation(pantry.id, {}), InvalidInputError);
await assert.rejects(
  app.items.createItem({
    name: 'Missing',
    quantity: 1,
    unit: 'kg',
    locationId: '550e8400-e29b-41d4-a716-446655440099',
  }),
  InvalidLocationReferenceError,
);
await assert.rejects(app.items.getItem('not-a-uuid'), InvalidInputError);

const unchangedId = (await app.items.getItem(rice.id)).id;
const ignored = await app.items.updateItem(rice.id, { name: 'Brown rice', id: fridge.id, createdAt: updatedAt });
assert.equal(ignored.id, unchangedId);
assert.equal(ignored.createdAt, rice.createdAt);
assert.equal(ignored.name, 'Brown rice');

const directory = mkdtempSync(join(tmpdir(), 'hagty-inventory-'));
const databasePath = join(directory, 'isolated.db');
try {
  const first = await setup(databasePath);
  const saved = await first.locations.createLocation({ name: 'Shed' });
  await first.items.createItem({ name: 'Tape', quantity: 3, unit: 'roll', locationId: saved.id });
  first.db.close();

  const secondDb = openDatabase(databasePath);
  const secondSql = client(secondDb);
  const secondLocations = createLocationRepository(secondSql);
  const secondItems = createItemRepository(secondSql);
  const reloaded = await secondItems.findAll();
  assert.equal(reloaded.length, 1);
  assert.equal(reloaded[0]?.name, 'Tape');
  assert.equal(reloaded[0]?.locationId, saved.id);
  assert.equal((await secondLocations.findById(saved.id))?.name, 'Shed');
  secondDb.close();
} finally {
  rmSync(directory, { recursive: true, force: true });
}

// Category CRUD, duplicate prevention, Arabic/English names, combined filters, and deletion.
const grains = await app.categories.createCategory({ name: '  Grains  ' });
const spices = await app.categories.createCategory({ name: 'Spices' });
const arabicCategory = await app.categories.createCategory({ name: 'بقوليات' });
assert.equal(grains.name, 'Grains');
assert.equal(arabicCategory.name, 'بقوليات');
await assert.rejects(app.categories.createCategory({ name: '  grains  ' }), DuplicateCategoryError);
await assert.rejects(app.categories.createCategory({ name: '  بقوليات ' }), DuplicateCategoryError);
await assert.rejects(app.categories.updateCategory(spices.id, { name: 'GRAINS' }), DuplicateCategoryError);

const renamedGrains = await app.categories.updateCategory(grains.id, { name: 'grains' });
assert.equal(renamedGrains.name, 'grains');

const categorizedItem = await app.items.createItem({
  name: 'Lentils',
  quantity: 2,
  unit: 'kg',
  locationId: pantry.id,
  categoryId: grains.id,
});
const uncategorizedItem = await app.items.createItem({
  name: 'Pepper',
  quantity: 100,
  unit: 'g',
  locationId: pantry.id,
  categoryId: null,
});
assert.equal(categorizedItem.categoryId, grains.id);
assert.equal(uncategorizedItem.categoryId, null);

assert.deepEqual(
  (await app.items.searchItems({ search: 'lent', locationId: pantry.id, categoryId: grains.id })).map((item) => item.id),
  [categorizedItem.id],
);
assert.deepEqual(
  (await app.items.searchItems({ locationId: pantry.id, categoryId: null })).map((item) => item.id),
  [uncategorizedItem.id],
);
assert.deepEqual(
  (await app.items.searchItems({ search: 'lent', locationId: pantry.id, categoryId: spices.id })).map((item) => item.id),
  [],
);

await assert.rejects(
  app.items.createItem({
    name: 'MissingCat',
    quantity: 1,
    unit: 'kg',
    categoryId: '550e8400-e29b-41d4-a716-446655440099',
  }),
  InvalidCategoryReferenceError,
);

await app.categories.deleteCategory(grains.id);
const afterCategoryDelete = await app.items.getItem(categorizedItem.id);
assert.equal(afterCategoryDelete.categoryId, null);
await assert.rejects(app.categories.getCategory(grains.id), CategoryNotFoundError);
await assert.rejects(app.categories.deleteCategory(grains.id), CategoryNotFoundError);

// Consumption: decimal quantities, optional notes, validation, insufficient stock, repeated consumptions, and atomic rollback.
const milk = await app.items.createItem({ name: 'Milk', quantity: 1.5, unit: 'L', locationId: null, categoryId: null });
const firstConsume = await app.consumption.consumeItem(milk.id, { quantity: 0.25, note: '  Breakfast  ' });
assert.equal(firstConsume.item.quantity, 1.25);
assert.equal(firstConsume.transaction.transactionType, 'consume');
assert.equal(firstConsume.transaction.quantityChange, -0.25);
assert.equal(firstConsume.transaction.previousQuantity, 1.5);
assert.equal(firstConsume.transaction.resultingQuantity, 1.25);
assert.equal(firstConsume.transaction.note, 'Breakfast');

const secondConsume = await app.consumption.consumeItem(milk.id, { quantity: 1.25, note: '   ' });
assert.equal(secondConsume.item.quantity, 0);
assert.equal(secondConsume.transaction.note, null);
assert.equal((await app.transactionRepository.findByItemId(milk.id)).length, 2);

await assert.rejects(app.consumption.consumeItem(milk.id, { quantity: 0.1 }), InsufficientStockError);
await assert.rejects(app.consumption.consumeItem(milk.id, { quantity: 0 }), InvalidInputError);
await assert.rejects(app.consumption.consumeItem(milk.id, { quantity: -0.5 }), InvalidInputError);
await assert.rejects(app.consumption.consumeItem(milk.id, { quantity: Number.NaN }), InvalidInputError);

// Atomic rollback when transaction insert fails inside withTransactionAsync.
const oats = await app.items.createItem({ name: 'Oats', quantity: 2, unit: 'kg', locationId: null, categoryId: null });
await assert.rejects(
  app.transactionRepository.recordConsumption({
    transactionId: firstConsume.transaction.id, // duplicate primary key forces SQLite failure after UPDATE items
    itemId: oats.id,
    quantity: 1,
    note: null,
    timestamp: updatedAt,
  }),
);
assert.equal((await app.items.getItem(oats.id)).quantity, 2);
assert.equal((await app.transactionRepository.findByItemId(oats.id)).length, 0);

// Restock: validation, decimal quantities, notes, state sync, transaction records, and atomic rollback.
const flour = await app.items.createItem({ name: 'Flour', quantity: 0.5, unit: 'kg', locationId: null, categoryId: null });
const firstRestock = await app.restock.restockItem(flour.id, { quantity: 1.5, note: '  Weekly shop  ' });
assert.equal(firstRestock.item.quantity, 2);
assert.equal(firstRestock.transaction.transactionType, 'restock');
assert.equal(firstRestock.transaction.quantityChange, 1.5);
assert.equal(firstRestock.transaction.previousQuantity, 0.5);
assert.equal(firstRestock.transaction.resultingQuantity, 2);
assert.equal(firstRestock.transaction.note, 'Weekly shop');

const secondRestock = await app.restock.restockItem(flour.id, { quantity: 0.25, note: '   ' });
assert.equal(secondRestock.item.quantity, 2.25);
assert.equal(secondRestock.transaction.note, null);
assert.equal((await app.transactionRepository.findByItemId(flour.id)).length, 2);

// Restock validation rejects zero, negative, NaN, and non-finite.
await assert.rejects(app.restock.restockItem(flour.id, { quantity: 0 }), InvalidInputError);
await assert.rejects(app.restock.restockItem(flour.id, { quantity: -1 }), InvalidInputError);
await assert.rejects(app.restock.restockItem(flour.id, { quantity: Number.NaN }), InvalidInputError);
await assert.rejects(app.restock.restockItem(flour.id, { quantity: Number.POSITIVE_INFINITY }), InvalidInputError);

// Restock of a non-existent item throws ItemNotFoundError.
await assert.rejects(app.restock.restockItem('550e8400-e29b-41d4-a716-446655440099', { quantity: 1 }), ItemNotFoundError);

// Atomic rollback: duplicate transaction ID causes restock to roll back — quantity unchanged.
await assert.rejects(
  app.transactionRepository.recordRestock({
    transactionId: firstRestock.transaction.id, // duplicate primary key forces SQLite failure after UPDATE items
    itemId: flour.id,
    quantity: 5,
    note: null,
    timestamp: updatedAt,
  }),
);
assert.equal((await app.items.getItem(flour.id)).quantity, 2.25);
assert.equal((await app.transactionRepository.findByItemId(flour.id)).length, 2);

app.db.close();
console.log('Repository and service checks passed against Node SQLite. expo-sqlite was not executed.');
