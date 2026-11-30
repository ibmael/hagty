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

export const categorySchema = z.object({
  id: uuidSchema,
  name: nonEmptyTextSchema,
  createdAt: utcTimestampSchema,
});

const locationIdSchema = z.union([uuidSchema, z.null()]);
const categoryIdSchema = z.union([uuidSchema, z.null()]);

export const itemSchema = z.object({
  id: uuidSchema,
  name: nonEmptyTextSchema,
  quantity: quantitySchema,
  unit: nonEmptyTextSchema,
  locationId: locationIdSchema,
  categoryId: categoryIdSchema,
  createdAt: utcTimestampSchema,
  updatedAt: utcTimestampSchema,
});

export const createItemInputSchema = z.object({
  name: nonEmptyTextSchema,
  quantity: quantitySchema,
  unit: nonEmptyTextSchema,
  locationId: locationIdSchema.default(null),
  categoryId: categoryIdSchema.default(null),
});

export const updateItemInputSchema = z
  .object({
    name: nonEmptyTextSchema.optional(),
    quantity: quantitySchema.optional(),
    unit: nonEmptyTextSchema.optional(),
    locationId: locationIdSchema.optional(),
    categoryId: categoryIdSchema.optional(),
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

export const createCategoryInputSchema = z.object({
  name: nonEmptyTextSchema,
});

export const updateCategoryInputSchema = z.object({
  name: nonEmptyTextSchema,
});

export const itemSearchSchema = z.object({
  search: z.string().optional(),
  locationId: locationIdSchema.optional(),
  categoryId: categoryIdSchema.optional(),
});

export type CreateItemInput = z.infer<typeof createItemInputSchema>;
export type UpdateItemInput = z.infer<typeof updateItemInputSchema>;
export type CreateLocationInput = z.infer<typeof createLocationInputSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationInputSchema>;
export type CreateCategoryInput = z.infer<typeof createCategoryInputSchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategoryInputSchema>;
export type ItemSearch = z.infer<typeof itemSearchSchema>;
