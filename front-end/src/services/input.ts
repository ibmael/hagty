import type { z } from 'zod';

import { InvalidInputError } from '../domain/errors';
import { uuidSchema } from '../domain/schemas';

export function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) {
    return result.data;
  }

  const issue = result.error.issues[0];
  throw new InvalidInputError(inputIssueMessage(issue?.path[0], issue?.message), { cause: result.error });
}

export function parseUuid(id: string): string {
  const result = uuidSchema.safeParse(id);
  if (!result.success) {
    throw new InvalidInputError('Enter a valid identifier.', { cause: result.error });
  }
  return result.data;
}

export function inputIssueMessage(field: PropertyKey | undefined, detail?: string): string {
  return messageFor(field, detail);
}

function messageFor(field: PropertyKey | undefined, detail: string | undefined): string {
  switch (field) {
    case 'name':
      return 'Enter a name.';
    case 'unit':
      return 'Enter a unit.';
    case 'quantity':
      if (detail?.includes('>0') || detail?.toLowerCase().includes('positive')) {
        return 'Enter a quantity greater than zero.';
      }
      return 'Enter a quantity that is zero or greater.';
    case 'locationId':
      return 'Choose a valid location.';
    case 'categoryId':
      return 'Choose a valid category.';
    case 'id':
      return 'Enter a valid identifier.';
    default:
      return detail && !detail.toLowerCase().includes('sql') ? detail : 'Enter a valid value.';
  }
}
