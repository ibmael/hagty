import { useStore } from 'zustand';

import { loadInventoryServices } from '../services/runtime';

import { createInventoryStore, type InventoryStoreState } from './inventory-store';

export const inventoryStore = createInventoryStore(loadInventoryServices);

export function useInventoryStore<T>(selector: (state: InventoryStoreState) => T): T {
  return useStore(inventoryStore, selector);
}
