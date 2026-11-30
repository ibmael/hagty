import type { TransactionRepository } from '../data/repositories/transaction-repository';
import type { Item } from '../domain/item';
import { restockItemInputSchema } from '../domain/schemas';
import { nowUtc } from '../domain/time';
import type { InventoryTransaction } from '../domain/transaction';

import { parseInput, parseUuid } from './input';

export type RestockResult = {
  item: Item;
  transaction: InventoryTransaction;
};

export type RestockService = {
  restockItem(itemId: string, input: unknown): Promise<RestockResult>;
};

type RestockServiceDependencies = {
  transactions: TransactionRepository;
  createId: () => string;
  now?: () => string;
};

export function createRestockService(dependencies: RestockServiceDependencies): RestockService {
  const { transactions, createId } = dependencies;
  const now = dependencies.now ?? nowUtc;

  return {
    async restockItem(itemId, input) {
      const validItemId = parseUuid(itemId);
      const parsed = parseInput(restockItemInputSchema, input);
      return transactions.recordRestock({
        transactionId: createId(),
        itemId: validItemId,
        quantity: parsed.quantity,
        note: parsed.note,
        timestamp: now(),
      });
    },
  };
}
