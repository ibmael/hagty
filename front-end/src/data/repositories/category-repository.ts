import { ZodError } from 'zod';

import type { Category } from '../../domain/category';
import { DuplicateCategoryError, InvalidInputError } from '../../domain/errors';
import { categorySchema, uuidSchema } from '../../domain/schemas';
import { DatabaseError } from '../errors';
import type { SqlClient } from '../sql-client';

const categoryOrder = 'ORDER BY created_at ASC, id ASC';

type CategoryRow = {
  id: string;
  name: string;
  created_at: string;
};

export type CategoryRepository = {
  create(category: Category): Promise<Category>;
  findById(id: string): Promise<Category | null>;
  findByNormalizedName(name: string): Promise<Category | null>;
  findAll(): Promise<Category[]>;
  update(category: Category): Promise<Category | null>;
  delete(id: string): Promise<boolean>;
};

function requireUuid(id: string): string {
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    throw new InvalidInputError('Enter a valid identifier.', { cause: parsed.error });
  }
  return parsed.data;
}

function mapCategory(row: CategoryRow): Category {
  const parsed = categorySchema.safeParse({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  });
  if (!parsed.success) {
    throw new DatabaseError('Stored category data is invalid.', { cause: parsed.error });
  }
  return parsed.data;
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Error && error.message.toLowerCase().includes('unique constraint failed');
}

async function guard<T>(message: string, action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof InvalidInputError || error instanceof DatabaseError || error instanceof DuplicateCategoryError) {
      throw error;
    }
    if (error instanceof ZodError) {
      throw new InvalidInputError('Enter a valid category.', { cause: error });
    }
    if (isUniqueConstraintError(error)) {
      throw new DuplicateCategoryError();
    }
    throw new DatabaseError(message, { cause: error });
  }
}

export function createCategoryRepository(db: SqlClient): CategoryRepository {
  return {
    async create(category) {
      return guard('Could not save the category.', async () => {
        const parsed = categorySchema.parse(category);
        await db.runAsync(
          'INSERT INTO categories (id, name, created_at) VALUES (?, ?, ?)',
          parsed.id,
          parsed.name,
          parsed.createdAt,
        );
        const stored = await findRow(db, parsed.id);
        if (!stored) {
          throw new DatabaseError('Could not read the category after saving it.');
        }
        return stored;
      });
    },
    findById(id) {
      return guard('Could not read the category.', () => findRow(db, requireUuid(id)));
    },
    findByNormalizedName(name) {
      return guard('Could not check existing categories.', async () => {
        const normalized = name.trim().toLowerCase();
        const row = await db.getFirstAsync<CategoryRow>(
          'SELECT id, name, created_at FROM categories WHERE lower(trim(name)) = ?',
          normalized,
        );
        return row ? mapCategory(row) : null;
      });
    },
    findAll() {
      return guard('Could not list categories.', async () => {
        const rows = await db.getAllAsync<CategoryRow>(
          `SELECT id, name, created_at FROM categories ${categoryOrder}`,
        );
        return rows.map(mapCategory);
      });
    },
    async update(category) {
      return guard('Could not update the category.', async () => {
        const parsed = categorySchema.parse(category);
        const result = await db.runAsync(
          'UPDATE categories SET name = ? WHERE id = ?',
          parsed.name,
          parsed.id,
        );
        if (result.changes === 0) {
          return null;
        }
        return findRow(db, parsed.id);
      });
    },
    async delete(id) {
      const categoryId = requireUuid(id);
      return guard('Could not delete the category.', async () => {
        const result = await db.runAsync('DELETE FROM categories WHERE id = ?', categoryId);
        return result.changes > 0;
      });
    },
  };
}

async function findRow(db: SqlClient, id: string): Promise<Category | null> {
  const row = await db.getFirstAsync<CategoryRow>(
    'SELECT id, name, created_at FROM categories WHERE id = ?',
    id,
  );
  return row ? mapCategory(row) : null;
}
