import { createStore, type StoreApi } from 'zustand';

import type { Item } from '../domain/item';
import type { Location } from '../domain/location';
import type { CreateItemInput, ItemSearch, UpdateItemInput } from '../domain/schemas';
import { errorMessage } from '../inventory/format';
import type { InventoryServices } from '../services/runtime';

export type InventoryStoreState = {
  items: Item[];
  locations: Location[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
  refresh: () => Promise<void>;
  createItem: (input: CreateItemInput) => Promise<Item>;
  updateItem: (id: string, input: UpdateItemInput) => Promise<Item>;
  deleteItem: (id: string) => Promise<void>;
  createLocation: (name: string) => Promise<Location>;
  updateLocation: (id: string, name: string) => Promise<Location>;
  deleteLocation: (id: string) => Promise<void>;
  searchItems: (query: ItemSearch) => Promise<Item[]>;
  getItem: (id: string) => Promise<Item>;
  getLocation: (id: string) => Promise<Location>;
};

export type InventoryStore = StoreApi<InventoryStoreState>;

export function createInventoryStore(getServices: () => Promise<InventoryServices>): InventoryStore {
  let request = 0;

  return createStore<InventoryStoreState>((set, get) => ({
    items: [],
    locations: [],
    status: 'idle',
    error: null,
    async refresh() {
      const current = ++request;
      if (get().status !== 'ready') {
        set({ status: 'loading', error: null });
      }
      try {
        const services = await getServices();
        const [items, locations] = await Promise.all([services.items.listItems(), services.locations.listLocations()]);
        if (current !== request) {
          return;
        }
        set({ items, locations, status: 'ready', error: null });
      } catch (loadError) {
        if (current !== request) {
          return;
        }
        const message = errorMessage(loadError);
        if (get().status === 'ready') {
          set({ error: message });
        } else {
          set({ status: 'error', error: message });
        }
        throw loadError;
      }
    },
    async createItem(input) {
      const services = await getServices();
      const created = await services.items.createItem(input);
      await get().refresh();
      return created;
    },
    async updateItem(id, input) {
      const services = await getServices();
      const saved = await services.items.updateItem(id, input);
      await get().refresh();
      return saved;
    },
    async deleteItem(id) {
      const services = await getServices();
      await services.items.deleteItem(id);
      await get().refresh();
    },
    async createLocation(name) {
      const services = await getServices();
      const created = await services.locations.createLocation({ name });
      await get().refresh();
      return created;
    },
    async updateLocation(id, name) {
      const services = await getServices();
      const saved = await services.locations.updateLocation(id, { name });
      await get().refresh();
      return saved;
    },
    async deleteLocation(id) {
      const services = await getServices();
      await services.locations.deleteLocation(id);
      await get().refresh();
    },
    async searchItems(query) {
      const services = await getServices();
      return services.items.searchItems(query);
    },
    async getItem(id) {
      const services = await getServices();
      return services.items.getItem(id);
    },
    async getLocation(id) {
      const services = await getServices();
      return services.locations.getLocation(id);
    },
  }));
}
