import { ZodError } from 'zod';

import { InvalidInputError } from '../../domain/errors';
import type { Item } from '../../domain/item';
import { itemSchema, uuidSchema, type ItemSearch } from '../../domain/schemas';
import { DatabaseError } from '../errors';
import { foldSearchText, foldedColumnSql } from '../search-fold';
import type { SqlClient } from '../sql-client';

const itemColumns = 'id, name, quantity, unit, location_id, category_id, created_at, updated_at';
const itemOrder = 'ORDER BY created_at ASC, id ASC';

type ItemRow = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  location_id: string | null;
  category_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ItemRepository = {
  create(item: Item): Promise<Item>;
  findById(id: string): Promise<Item | null>;
  findAll(): Promise<Item[]>;
  update(item: Item): Promise<Item | null>;
  delete(id: string): Promise<boolean>;
  search(query: ItemSearch): Promise<Item[]>;
};

function requireUuid(id: string): string {
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    throw new InvalidInputError('Enter a valid identifier.', { cause: parsed.error });
  }
  return parsed.data;
}

function mapItem(row: ItemRow): Item {
  const parsed = itemSchema.safeParse({
    id: row.id,
    name: row.name,
    quantity: row.quantity,
    unit: row.unit,
    locationId: row.location_id,
    categoryId: row.category_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
  if (!parsed.success) {
    throw new DatabaseError('Stored item data is invalid.', { cause: parsed.error });
  }
  return parsed.data;
}

function normalizeSearch(search: string | undefined): string | null {
  if (search === undefined) {
    return null;
  }
  const trimmed = search.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function likePattern(search: string): string {
  const escaped = foldSearchText(search).replace(/[\\%_]/g, (character) => `\\${character}`);
  return `%${escaped}%`;
}

async function guard<T>(message: string, action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof InvalidInputError || error instanceof DatabaseError) {
      throw error;
    }
    if (error instanceof ZodError) {
      throw new InvalidInputError('Enter a valid item.', { cause: error });
    }
    throw new DatabaseError(message, { cause: error });
  }
}

export function createItemRepository(db: SqlClient): ItemRepository {
  return {
    async create(item) {
      return guard('Could not save the item.', async () => {
        const parsed = itemSchema.parse(item);
        await db.runAsync(
          `INSERT INTO items (${itemColumns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          parsed.id,
          parsed.name,
          parsed.quantity,
          parsed.unit,
          parsed.locationId,
          parsed.categoryId,
          parsed.createdAt,
          parsed.updatedAt,
        );
        const stored = await findRow(db, parsed.id);
        if (!stored) {
          throw new DatabaseError('Could not read the item after saving it.');
        }
        return stored;
      });
    },
    findById(id) {
      return guard('Could not read the item.', () => findRow(db, requireUuid(id)));
    },
    findAll() {
      return guard('Could not list items.', async () => {
        const rows = await db.getAllAsync<ItemRow>(`SELECT ${itemColumns} FROM items ${itemOrder}`);
        return rows.map(mapItem);
      });
    },
    async update(item) {
      return guard('Could not update the item.', async () => {
        const parsed = itemSchema.parse(item);
        const result = await db.runAsync(
          `UPDATE items
           SET name = ?, quantity = ?, unit = ?, location_id = ?, category_id = ?, updated_at = ?
           WHERE id = ?`,
          parsed.name,
          parsed.quantity,
          parsed.unit,
          parsed.locationId,
          parsed.categoryId,
          parsed.updatedAt,
          parsed.id,
        );
        if (result.changes === 0) {
          return null;
        }
        return findRow(db, parsed.id);
      });
    },
    async delete(id) {
      const itemId = requireUuid(id);
      return guard('Could not delete the item.', async () => {
        const result = await db.runAsync('DELETE FROM items WHERE id = ?', itemId);
        return result.changes > 0;
      });
    },
    search(query) {
      const text = normalizeSearch(query.search);
      const pattern = text === null ? null : likePattern(text);
      const anyLocation = query.locationId === undefined ? 1 : 0;
      const unassigned = query.locationId === null ? 1 : 0;
      const assigned = typeof query.locationId === 'string' ? 1 : 0;
      const locationId = typeof query.locationId === 'string' ? requireUuid(query.locationId) : null;
      const anyCategory = query.categoryId === undefined ? 1 : 0;
      const uncategorized = query.categoryId === null ? 1 : 0;
      const assignedCategory = typeof query.categoryId === 'string' ? 1 : 0;
      const categoryId = typeof query.categoryId === 'string' ? requireUuid(query.categoryId) : null;

      return guard('Could not search items.', async () => {
        const rows = await db.getAllAsync<ItemRow>(
          `SELECT ${itemColumns}
           FROM items
           WHERE (? IS NULL OR ${foldedColumnSql('name')} LIKE ? ESCAPE '\\')
             AND (
               ? = 1
               OR (? = 1 AND location_id IS NULL)
               OR (? = 1 AND location_id = ?)
             )
             AND (
               ? = 1
               OR (? = 1 AND category_id IS NULL)
               OR (? = 1 AND category_id = ?)
             )
           ${itemOrder}`,
          pattern,
          pattern,
          anyLocation,
          unassigned,
          assigned,
          locationId,
          anyCategory,
          uncategorized,
          assignedCategory,
          categoryId,
        );
        return rows.map(mapItem);
      });
    },
  };
}

async function findRow(db: SqlClient, id: string): Promise<Item | null> {
  const row = await db.getFirstAsync<ItemRow>(`SELECT ${itemColumns} FROM items WHERE id = ?`, id);
  return row ? mapItem(row) : null;
}
