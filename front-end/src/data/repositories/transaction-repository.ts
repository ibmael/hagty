import { ZodError } from 'zod';

import { InsufficientStockError, InvalidInputError, ItemNotFoundError } from '../../domain/errors';
import type { Item } from '../../domain/item';
import {
  inventoryTransactionSchema,
  itemSchema,
  positiveQuantitySchema,
  utcTimestampSchema,
  uuidSchema,
} from '../../domain/schemas';
import type { InventoryTransaction } from '../../domain/transaction';
import { DatabaseError } from '../errors';
import type { SqlClient } from '../sql-client';

const itemColumns = 'id, name, quantity, unit, location_id, category_id, created_at, updated_at';
const transactionColumns =
  'id, item_id, transaction_type, quantity_change, previous_quantity, resulting_quantity, note, created_at';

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

type TransactionRow = {
  id: string;
  item_id: string;
  transaction_type: string;
  quantity_change: number;
  previous_quantity: number;
  resulting_quantity: number;
  note: string | null;
  created_at: string;
};

export type RecordConsumptionParams = {
  transactionId: string;
  itemId: string;
  quantity: number;
  note: string | null;
  timestamp: string;
};

export type RecordRestockParams = {
  transactionId: string;
  itemId: string;
  quantity: number;
  note: string | null;
  timestamp: string;
};

export type TransactionRepository = {
  recordConsumption(params: RecordConsumptionParams): Promise<{ item: Item; transaction: InventoryTransaction }>;
  recordRestock(params: RecordRestockParams): Promise<{ item: Item; transaction: InventoryTransaction }>;
  findByItemId(itemId: string): Promise<InventoryTransaction[]>;
};

export function subtractQuantity(current: number, delta: number): number {
  const result = Math.round((current - delta) * 1e9) / 1e9;
  return result === 0 ? 0 : result;
}

export function addQuantity(current: number, delta: number): number {
  return Math.round((current + delta) * 1e9) / 1e9;
}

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

function mapTransaction(row: TransactionRow): InventoryTransaction {
  const parsed = inventoryTransactionSchema.safeParse({
    id: row.id,
    itemId: row.item_id,
    transactionType: row.transaction_type,
    quantityChange: row.quantity_change,
    previousQuantity: row.previous_quantity,
    resultingQuantity: row.resulting_quantity,
    note: row.note,
    createdAt: row.created_at,
  });
  if (!parsed.success) {
    throw new DatabaseError('Stored transaction data is invalid.', { cause: parsed.error });
  }
  return parsed.data;
}

async function guard<T>(message: string, action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (
      error instanceof InvalidInputError ||
      error instanceof DatabaseError ||
      error instanceof ItemNotFoundError ||
      error instanceof InsufficientStockError
    ) {
      throw error;
    }
    if (error instanceof ZodError) {
      throw new InvalidInputError('Enter a valid consumption amount.', { cause: error });
    }
    throw new DatabaseError(message, { cause: error });
  }
}

export function createTransactionRepository(db: SqlClient): TransactionRepository {
  return {
    recordConsumption(params) {
      return guard('Could not record consumption.', async () => {
        const transactionId = requireUuid(params.transactionId);
        const itemId = requireUuid(params.itemId);
        const quantity = positiveQuantitySchema.parse(params.quantity);
        const timestamp = utcTimestampSchema.parse(params.timestamp);
        const note = params.note === null ? null : params.note.trim() || null;

        let result: { item: Item; transaction: InventoryTransaction } | null = null;

        await db.withTransactionAsync(async () => {
          const existing = await db.getFirstAsync<ItemRow>(
            `SELECT ${itemColumns} FROM items WHERE id = ?`,
            itemId,
          );
          if (!existing) {
            throw new ItemNotFoundError();
          }

          const resultingQuantity = subtractQuantity(existing.quantity, quantity);
          if (resultingQuantity < 0) {
            throw new InsufficientStockError();
          }

          const updated = await db.runAsync(
            'UPDATE items SET quantity = ?, updated_at = ? WHERE id = ? AND quantity >= ?',
            resultingQuantity,
            timestamp,
            itemId,
            quantity,
          );
          if (updated.changes === 0) {
            throw new InsufficientStockError();
          }

          await db.runAsync(
            `INSERT INTO inventory_transactions (${transactionColumns}) VALUES (?, ?, 'consume', ?, ?, ?, ?, ?)`,
            transactionId,
            itemId,
            -quantity,
            existing.quantity,
            resultingQuantity,
            note,
            timestamp,
          );

          const savedItemRow = await db.getFirstAsync<ItemRow>(
            `SELECT ${itemColumns} FROM items WHERE id = ?`,
            itemId,
          );
          const savedTxRow = await db.getFirstAsync<TransactionRow>(
            `SELECT ${transactionColumns} FROM inventory_transactions WHERE id = ?`,
            transactionId,
          );
          if (!savedItemRow || !savedTxRow) {
            throw new DatabaseError('Could not read the updated item after recording consumption.');
          }

          result = {
            item: mapItem(savedItemRow),
            transaction: mapTransaction(savedTxRow),
          };
        });

        if (!result) {
          throw new DatabaseError('Could not record consumption.');
        }
        return result;
      });
    },
    recordRestock(params) {
      return guard('Could not record restock.', async () => {
        const transactionId = requireUuid(params.transactionId);
        const itemId = requireUuid(params.itemId);
        const quantity = positiveQuantitySchema.parse(params.quantity);
        const timestamp = utcTimestampSchema.parse(params.timestamp);
        const note = params.note === null ? null : params.note.trim() || null;

        let result: { item: Item; transaction: InventoryTransaction } | null = null;

        await db.withTransactionAsync(async () => {
          const existing = await db.getFirstAsync<ItemRow>(
            `SELECT ${itemColumns} FROM items WHERE id = ?`,
            itemId,
          );
          if (!existing) {
            throw new ItemNotFoundError();
          }

          const resultingQuantity = addQuantity(existing.quantity, quantity);

          const updated = await db.runAsync(
            'UPDATE items SET quantity = ?, updated_at = ? WHERE id = ?',
            resultingQuantity,
            timestamp,
            itemId,
          );
          if (updated.changes === 0) {
            throw new ItemNotFoundError();
          }

          await db.runAsync(
            `INSERT INTO inventory_transactions (${transactionColumns}) VALUES (?, ?, 'restock', ?, ?, ?, ?, ?)`,
            transactionId,
            itemId,
            quantity,
            existing.quantity,
            resultingQuantity,
            note,
            timestamp,
          );

          const savedItemRow = await db.getFirstAsync<ItemRow>(
            `SELECT ${itemColumns} FROM items WHERE id = ?`,
            itemId,
          );
          const savedTxRow = await db.getFirstAsync<TransactionRow>(
            `SELECT ${transactionColumns} FROM inventory_transactions WHERE id = ?`,
            transactionId,
          );
          if (!savedItemRow || !savedTxRow) {
            throw new DatabaseError('Could not read the updated item after recording restock.');
          }

          result = {
            item: mapItem(savedItemRow),
            transaction: mapTransaction(savedTxRow),
          };
        });

        if (!result) {
          throw new DatabaseError('Could not record restock.');
        }
        return result;
      });
    },
    findByItemId(itemId) {
      const validId = requireUuid(itemId);
      return guard('Could not read item transactions.', async () => {
        const rows = await db.getAllAsync<TransactionRow>(
          `SELECT ${transactionColumns}
           FROM inventory_transactions
           WHERE item_id = ?
           ORDER BY created_at DESC, id DESC`,
          validId,
        );
        return rows.map(mapTransaction);
      });
    },
  };
}
