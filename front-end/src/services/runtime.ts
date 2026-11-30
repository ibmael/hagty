import { getItemRepository, getLocationRepository } from '../data/repositories';
import { createId } from '../domain/id';
import { nowUtc } from '../domain/time';

import { createItemService, type ItemService } from './item-service';
import { createLocationService, type LocationService } from './location-service';

export async function getInventoryServices(): Promise<{
  items: ItemService;
  locations: LocationService;
}> {
  const [items, locations] = await Promise.all([getItemRepository(), getLocationRepository()]);
  return {
    items: createItemService({ items, locations, createId, now: nowUtc }),
    locations: createLocationService({ locations, createId, now: nowUtc }),
  };
}
