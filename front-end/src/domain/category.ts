import type { z } from 'zod';

import type { categorySchema } from './schemas';

export type Category = z.infer<typeof categorySchema>;

export type { CreateCategoryInput, UpdateCategoryInput } from './schemas';
