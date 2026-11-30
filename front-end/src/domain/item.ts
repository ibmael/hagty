import type { z } from 'zod';

import type { itemSchema } from './schemas';

export type Item = z.infer<typeof itemSchema>;

export type { CreateItemInput, ItemSearch, UpdateItemInput } from './schemas';
