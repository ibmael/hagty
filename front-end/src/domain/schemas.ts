import { z } from 'zod';

export const uuidSchema = z.uuid();

export const nonEmptyTextSchema = z.string().trim().min(1);

export const utcTimestampSchema = z.iso.datetime({ offset: true }).refine(
  (value) => value.endsWith('Z') || value.endsWith('+00:00'),
  'Expected an ISO 8601 UTC timestamp.',
);

export const quantitySchema = z.number().finite().nonnegative();
export const positiveQuantitySchema = z.number().finite().positive();
export const transactionTypeSchema = z.enum(['consume', 'restock', 'receipt_import', 'undo']);

export const optionalNoteSchema = z
  .string()
  .trim()
  .transform((value) => (value.length === 0 ? null : value))
  .nullable()
  .default(null);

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

export const inventoryTransactionSchema = z.object({
  id: uuidSchema,
  itemId: uuidSchema,
  transactionType: transactionTypeSchema,
  quantityChange: z
    .number()
    .finite()
    .refine((value) => value !== 0, 'Quantity change cannot be zero.'),
  previousQuantity: quantitySchema,
  resultingQuantity: quantitySchema,
  note: z.union([nonEmptyTextSchema, z.null()]),
  createdAt: utcTimestampSchema,
});

export const consumeItemInputSchema = z.object({
  quantity: positiveQuantitySchema,
  note: optionalNoteSchema,
});

export const restockItemInputSchema = z.object({
  quantity: positiveQuantitySchema,
  note: optionalNoteSchema,
});

export type CreateItemInput = z.infer<typeof createItemInputSchema>;
export type UpdateItemInput = z.infer<typeof updateItemInputSchema>;
export type CreateLocationInput = z.infer<typeof createLocationInputSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationInputSchema>;
export type CreateCategoryInput = z.infer<typeof createCategoryInputSchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategoryInputSchema>;
export type ItemSearch = z.infer<typeof itemSearchSchema>;
export type ConsumeItemInput = z.infer<typeof consumeItemInputSchema>;
export type RestockItemInput = z.infer<typeof restockItemInputSchema>;
