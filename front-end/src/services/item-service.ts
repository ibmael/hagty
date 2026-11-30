import type { CategoryRepository } from '../data/repositories/category-repository';
import type { ItemRepository } from '../data/repositories/item-repository';
import type { LocationRepository } from '../data/repositories/location-repository';
import {
  InvalidCategoryReferenceError,
  InvalidLocationReferenceError,
  ItemNotFoundError,
} from '../domain/errors';
import type { Item } from '../domain/item';
import {
  createItemInputSchema,
  itemSearchSchema,
  updateItemInputSchema,
  type ItemSearch,
} from '../domain/schemas';
import { nowUtc } from '../domain/time';

import { parseInput, parseUuid } from './input';

export type ItemService = {
  createItem(input: unknown): Promise<Item>;
  getItem(id: string): Promise<Item>;
  listItems(): Promise<Item[]>;
  updateItem(id: string, input: unknown): Promise<Item>;
  deleteItem(id: string): Promise<void>;
  searchItems(query: ItemSearch): Promise<Item[]>;
};

type ItemServiceDependencies = {
  items: ItemRepository;
  locations: LocationRepository;
  categories: CategoryRepository;
  createId: () => string;
  now?: () => string;
};

export function createItemService(dependencies: ItemServiceDependencies): ItemService {
  const { items, locations, categories, createId } = dependencies;
  const now = dependencies.now ?? nowUtc;

  return {
    async createItem(input) {
      const parsed = parseInput(createItemInputSchema, input);
      await requireLocation(locations, parsed.locationId);
      await requireCategory(categories, parsed.categoryId);
      const timestamp = now();
      return items.create({
        id: createId(),
        name: parsed.name,
        quantity: parsed.quantity,
        unit: parsed.unit,
        locationId: parsed.locationId,
        categoryId: parsed.categoryId,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    },
    async getItem(id) {
      const item = await items.findById(parseUuid(id));
      if (!item) {
        throw new ItemNotFoundError();
      }
      return item;
    },
    listItems() {
      return items.findAll();
    },
    async updateItem(id, input) {
      const itemId = parseUuid(id);
      const existing = await items.findById(itemId);
      if (!existing) {
        throw new ItemNotFoundError();
      }
      const parsed = parseInput(updateItemInputSchema, input);
      const next = {
        ...existing,
        ...parsed,
        id: existing.id,
        createdAt: existing.createdAt,
        updatedAt: now(),
      };
      await requireLocation(locations, next.locationId);
      await requireCategory(categories, next.categoryId);
      const saved = await items.update(next);
      if (!saved) {
        throw new ItemNotFoundError();
      }
      return saved;
    },
    async deleteItem(id) {
      const deleted = await items.delete(parseUuid(id));
      if (!deleted) {
        throw new ItemNotFoundError();
      }
    },
    searchItems(query) {
      return items.search(parseInput(itemSearchSchema, query));
    },
  };
}

async function requireLocation(locations: LocationRepository, locationId: string | null): Promise<void> {
  if (locationId === null) {
    return;
  }
  const location = await locations.findById(locationId);
  if (!location) {
    throw new InvalidLocationReferenceError();
  }
}

async function requireCategory(categories: CategoryRepository, categoryId: string | null): Promise<void> {
  if (categoryId === null) {
    return;
  }
  const category = await categories.findById(categoryId);
  if (!category) {
    throw new InvalidCategoryReferenceError();
  }
}
