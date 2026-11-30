/**
 * Checks the Zustand inventory store against in-memory services.
 * It does not open SQLite or hagty.db.
 */
import assert from 'node:assert/strict';

import type { Item } from '../src/domain/item.ts';
import type { Location } from '../src/domain/location.ts';
import type { InventoryServices } from '../src/services/runtime.ts';
import { createInventoryStore } from '../src/state/inventory-store.ts';

const location: Location = { id: 'loc-1', name: 'Pantry', createdAt: '2026-11-30T14:43:00.000Z' };
const item: Item = {
  id: 'item-1',
  name: 'Rice',
  quantity: 1,
  unit: 'kg',
  locationId: location.id,
  createdAt: '2026-11-30T14:43:00.000Z',
  updatedAt: '2026-11-30T14:43:00.000Z',
};

function services(snapshot: { items: Item[]; locations: Location[] }): InventoryServices {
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
  };
}

const snapshot = { items: [] as Item[], locations: [] as Location[] };
let releaseFirst: () => void = () => undefined;
let reads = 0;
const store = createInventoryStore(async () => {
  reads += 1;
  if (reads === 1) {
    await new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    return services({ items: [], locations: [] });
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
await store.getState().createItem({ name: 'Rice', quantity: 1, unit: 'kg', locationId: location.id });
assert.deepEqual(store.getState().items.map((entry) => entry.id), [item.id]);
assert.deepEqual(store.getState().locations.map((entry) => entry.id), [location.id]);

await store.getState().deleteLocation(location.id);
assert.equal(store.getState().locations.length, 0);
assert.equal(store.getState().items[0]?.locationId, null);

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
