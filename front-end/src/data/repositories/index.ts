import { initializeDatabase } from '../database';

import { createItemRepository, type ItemRepository } from './item-repository';
import { createLocationRepository, type LocationRepository } from './location-repository';

export async function getItemRepository(): Promise<ItemRepository> {
  return createItemRepository(await initializeDatabase());
}

export async function getLocationRepository(): Promise<LocationRepository> {
  return createLocationRepository(await initializeDatabase());
}
