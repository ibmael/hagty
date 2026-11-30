import type { TransactionRepository } from '../data/repositories/transaction-repository';
import type { Item } from '../domain/item';
import { consumeItemInputSchema } from '../domain/schemas';
import { nowUtc } from '../domain/time';
import type { InventoryTransaction } from '../domain/transaction';

import { parseInput, parseUuid } from './input';

export type ConsumptionResult = {
  item: Item;
  transaction: InventoryTransaction;
};

export type ConsumptionService = {
  consumeItem(itemId: string, input: unknown): Promise<ConsumptionResult>;
};

type ConsumptionServiceDependencies = {
  transactions: TransactionRepository;
  createId: () => string;
  now?: () => string;
};

export function createConsumptionService(dependencies: ConsumptionServiceDependencies): ConsumptionService {
  const { transactions, createId } = dependencies;
  const now = dependencies.now ?? nowUtc;

  return {
    async consumeItem(itemId, input) {
      const validItemId = parseUuid(itemId);
      const parsed = parseInput(consumeItemInputSchema, input);
      return transactions.recordConsumption({
        transactionId: createId(),
        itemId: validItemId,
        quantity: parsed.quantity,
        note: parsed.note,
        timestamp: now(),
      });
    },
  };
}
