import { z } from 'zod';

export const uuidSchema = z.uuid();

export const nonEmptyTextSchema = z.string().trim().min(1);

export const utcTimestampSchema = z.iso.datetime({ offset: true }).refine(
  (value) => value.endsWith('Z') || value.endsWith('+00:00'),
  'Expected an ISO 8601 UTC timestamp.',
);

export const quantitySchema = z.number().finite().nonnegative();

export const locationSchema = z.object({
  id: uuidSchema,
  name: nonEmptyTextSchema,
  createdAt: utcTimestampSchema,
});

export const itemSchema = z.object({
  id: uuidSchema,
  name: nonEmptyTextSchema,
  quantity: quantitySchema,
  unit: nonEmptyTextSchema,
  locationId: z.union([uuidSchema, z.null()]),
  createdAt: utcTimestampSchema,
  updatedAt: utcTimestampSchema,
});
