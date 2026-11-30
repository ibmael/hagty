/**
 * Checks the Zustand inventory store against in-memory services.
 * It does not open SQLite or hagty.db.
 */
import assert from 'node:assert/strict';

import type { Category } from '../src/domain/category.ts';
import type { Item } from '../src/domain/item.ts';
import type { Location } from '../src/domain/location.ts';
import type { InventoryTransaction } from '../src/domain/transaction.ts';
import type { InventoryServices } from '../src/services/runtime.ts';
import { createInventoryStore } from '../src/state/inventory-store.ts';

const location: Location = { id: 'loc-1', name: 'Pantry', createdAt: '2026-11-30T14:43:00.000Z' };
const category: Category = { id: 'cat-1', name: 'Grains', createdAt: '2026-11-30T14:43:00.000Z' };
const item: Item = {
  id: 'item-1',
  name: 'Rice',
  quantity: 1,
  unit: 'kg',
  locationId: location.id,
  categoryId: category.id,
  createdAt: '2026-11-30T14:43:00.000Z',
  updatedAt: '2026-11-30T14:43:00.000Z',
};

function services(snapshot: { items: Item[]; locations: Location[]; categories: Category[] }): InventoryServices {
  return {
    items: {
      async listItems() {
        return snapshot.items;
      },
      async createItem() {
        snapshot.items = [...snapshot.items, item];
        return item;
      },
      async getItem(id) {
        const found = snapshot.items.find((entry) => entry.id === id);
        if (!found) {
          throw new Error('Item not found.');
        }
        return found;
      },
      async updateItem() {
        throw new Error('not used');
      },
      async deleteItem(id) {
        snapshot.items = snapshot.items.filter((entry) => entry.id !== id);
      },
      async searchItems() {
        return snapshot.items;
      },
    },
    locations: {
      async listLocations() {
        return snapshot.locations;
      },
      async createLocation() {
        throw new Error('not used');
      },
      async getLocation() {
        throw new Error('not used');
      },
      async updateLocation() {
        throw new Error('not used');
      },
      async deleteLocation(id) {
        snapshot.locations = snapshot.locations.filter((entry) => entry.id !== id);
        snapshot.items = snapshot.items.map((entry) => (entry.locationId === id ? { ...entry, locationId: null } : entry));
      },
    },
    categories: {
      async listCategories() {
        return snapshot.categories;
      },
      async createCategory(input) {
        const next = { ...category, name: (input as { name: string }).name };
        snapshot.categories = [...snapshot.categories, next];
        return next;
      },
      async getCategory(id) {
        const found = snapshot.categories.find((entry) => entry.id === id);
        if (!found) {
          throw new Error('Category not found.');
        }
        return found;
      },
      async updateCategory(id, input) {
        const updated = { ...category, id, name: (input as { name: string }).name };
        snapshot.categories = snapshot.categories.map((entry) => (entry.id === id ? updated : entry));
        return updated;
      },
      async deleteCategory(id) {
        snapshot.categories = snapshot.categories.filter((entry) => entry.id !== id);
        snapshot.items = snapshot.items.map((entry) => (entry.categoryId === id ? { ...entry, categoryId: null } : entry));
      },
    },
    consumption: {
      async consumeItem(id, input) {
        const parsed = input as { quantity: number; note?: string | null };
        const target = snapshot.items.find((entry) => entry.id === id);
        if (!target) {
          throw new Error('Item not found.');
        }
        const updated: Item = { ...target, quantity: target.quantity - parsed.quantity };
        snapshot.items = snapshot.items.map((entry) => (entry.id === id ? updated : entry));
        const tx: InventoryTransaction = {
          id: 'tx-1',
          itemId: id,
          transactionType: 'consume',
          quantityChange: -parsed.quantity,
          previousQuantity: target.quantity,
          resultingQuantity: updated.quantity,
          note: parsed.note ?? null,
          createdAt: '2026-11-30T14:43:00.000Z',
        };
        return { item: updated, transaction: tx };
      },
    },
    restock: {
      async restockItem(id, input) {
        const parsed = input as { quantity: number; note?: string | null };
        const target = snapshot.items.find((entry) => entry.id === id);
        if (!target) {
          throw new Error('Item not found.');
        }
        const updated: Item = { ...target, quantity: target.quantity + parsed.quantity };
        snapshot.items = snapshot.items.map((entry) => (entry.id === id ? updated : entry));
        const tx: InventoryTransaction = {
          id: 'tx-2',
          itemId: id,
          transactionType: 'restock',
          quantityChange: parsed.quantity,
          previousQuantity: target.quantity,
          resultingQuantity: updated.quantity,
          note: parsed.note ?? null,
          createdAt: '2026-11-30T14:43:00.000Z',
        };
        return { item: updated, transaction: tx };
      },
    },
  };
}

const snapshot = { items: [] as Item[], locations: [] as Location[], categories: [] as Category[] };
let releaseFirst: () => void = () => undefined;
let reads = 0;
const store = createInventoryStore(async () => {
  reads += 1;
  if (reads === 1) {
    await new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    return services({ items: [], locations: [], categories: [] });
  }
  return services(snapshot);
});

const first = store.getState().refresh();
const second = store.getState().refresh();
releaseFirst();
await first;
await second;
assert.equal(store.getState().status, 'ready');
assert.deepEqual(store.getState().items, []);

snapshot.items = [];
snapshot.locations = [location];
snapshot.categories = [category];
await store.getState().createItem({ name: 'Rice', quantity: 1, unit: 'kg', locationId: location.id, categoryId: category.id });
assert.deepEqual(store.getState().items.map((entry) => entry.id), [item.id]);
assert.deepEqual(store.getState().locations.map((entry) => entry.id), [location.id]);
assert.deepEqual(store.getState().categories.map((entry) => entry.id), [category.id]);

await store.getState().consumeItem(item.id, { quantity: 0.25, note: null });
assert.equal(store.getState().items[0]?.quantity, 0.75);

await store.getState().restockItem(item.id, { quantity: 0.5, note: 'Top up' });
assert.equal(store.getState().items[0]?.quantity, 1.25);

await store.getState().deleteLocation(location.id);
assert.equal(store.getState().locations.length, 0);
assert.equal(store.getState().items[0]?.locationId, null);

await store.getState().deleteCategory(category.id);
assert.equal(store.getState().categories.length, 0);
assert.equal(store.getState().items[0]?.categoryId, null);

let failed = false;
const failing = createInventoryStore(async () => {
  throw new Error('Database unavailable.');
});
await failing.getState().refresh().catch(() => {
  failed = true;
});
assert.equal(failed, true);
assert.equal(failing.getState().status, 'error');
assert.equal(failing.getState().error, 'Database unavailable.');

console.log('Zustand store checks passed against in-memory services. SQLite was not opened.');
