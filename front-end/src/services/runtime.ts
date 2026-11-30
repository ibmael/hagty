import { getItemRepository, getLocationRepository } from '../data/repositories';
import { createId } from '../domain/id';
import { nowUtc } from '../domain/time';

import { createItemService, type ItemService } from './item-service';
import { createLocationService, type LocationService } from './location-service';

export type InventoryServices = {
  items: ItemService;
  locations: LocationService;
};

let servicesPromise: Promise<InventoryServices> | null = null;

export function loadInventoryServices(): Promise<InventoryServices> {
  servicesPromise ??= getInventoryServices().catch((error: unknown) => {
    servicesPromise = null;
    throw error;
  });
  return servicesPromise;
}

export async function getInventoryServices(): Promise<InventoryServices> {
  const [items, locations] = await Promise.all([getItemRepository(), getLocationRepository()]);
  return {
    items: createItemService({ items, locations, createId, now: nowUtc }),
    locations: createLocationService({ locations, createId, now: nowUtc }),
  };
}
