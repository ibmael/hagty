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

const locationIdSchema = z.union([uuidSchema, z.null()]);

export const createItemInputSchema = z.object({
  name: nonEmptyTextSchema,
  quantity: quantitySchema,
  unit: nonEmptyTextSchema,
  locationId: locationIdSchema.default(null),
});

export const updateItemInputSchema = z
  .object({
    name: nonEmptyTextSchema.optional(),
    quantity: quantitySchema.optional(),
    unit: nonEmptyTextSchema.optional(),
    locationId: locationIdSchema.optional(),
  })
  .refine((value) => Object.values(value).some((entry) => entry !== undefined), {
    message: 'Enter a change to save.',
  });

export const createLocationInputSchema = z.object({
  name: nonEmptyTextSchema,
});

export const updateLocationInputSchema = z.object({
  name: nonEmptyTextSchema,
});

export const itemSearchSchema = z.object({
  search: z.string().optional(),
  locationId: locationIdSchema.optional(),
});

export type CreateItemInput = z.infer<typeof createItemInputSchema>;
export type UpdateItemInput = z.infer<typeof updateItemInputSchema>;
export type CreateLocationInput = z.infer<typeof createLocationInputSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationInputSchema>;
export type ItemSearch = z.infer<typeof itemSearchSchema>;
