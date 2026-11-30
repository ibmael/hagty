import type { SQLiteDatabase } from 'expo-sqlite';

import type { Item } from '@/src/domain/item';
import { itemSchema, uuidSchema } from '@/src/domain/schemas';

import { initializeDatabase } from '../database';

type ItemRow = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  location_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ItemRepository = {
  findById(id: string): Promise<Item | null>;
  findAll(): Promise<Item[]>;
};

function mapItem(row: ItemRow): Item {
  return itemSchema.parse({
    id: row.id,
    name: row.name,
    quantity: row.quantity,
    unit: row.unit,
    locationId: row.location_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export function createItemRepository(db: SQLiteDatabase): ItemRepository {
  return {
    async findById(id) {
      const itemId = uuidSchema.parse(id);
      const row = await db.getFirstAsync<ItemRow>(
        `SELECT id, name, quantity, unit, location_id, created_at, updated_at
         FROM items
         WHERE id = ?`,
        itemId,
      );
      return row ? mapItem(row) : null;
    },
    async findAll() {
      const rows = await db.getAllAsync<ItemRow>(
        `SELECT id, name, quantity, unit, location_id, created_at, updated_at
         FROM items
         ORDER BY created_at ASC, id ASC`,
      );
      return rows.map(mapItem);
    },
  };
}

export async function getItemRepository(): Promise<ItemRepository> {
  return createItemRepository(await initializeDatabase());
}
