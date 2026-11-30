import type { z } from 'zod';

import type { inventoryTransactionSchema, transactionTypeSchema } from './schemas';

export type TransactionType = z.infer<typeof transactionTypeSchema>;
export type InventoryTransaction = z.infer<typeof inventoryTransactionSchema>;

export type { ConsumeItemInput, RestockItemInput } from './schemas';
