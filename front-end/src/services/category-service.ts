import type { CategoryRepository } from '../data/repositories/category-repository';
import type { Category } from '../domain/category';
import { CategoryNotFoundError, DuplicateCategoryError } from '../domain/errors';
import { createCategoryInputSchema, updateCategoryInputSchema } from '../domain/schemas';
import { nowUtc } from '../domain/time';

import { parseInput, parseUuid } from './input';

export type CategoryService = {
  createCategory(input: unknown): Promise<Category>;
  getCategory(id: string): Promise<Category>;
  listCategories(): Promise<Category[]>;
  updateCategory(id: string, input: unknown): Promise<Category>;
  deleteCategory(id: string): Promise<void>;
};

type CategoryServiceDependencies = {
  categories: CategoryRepository;
  createId: () => string;
  now?: () => string;
};

export function createCategoryService(dependencies: CategoryServiceDependencies): CategoryService {
  const { categories, createId } = dependencies;
  const now = dependencies.now ?? nowUtc;

  async function ensureUniqueName(name: string, excludeId?: string): Promise<void> {
    const duplicate = await categories.findByNormalizedName(name);
    if (duplicate && duplicate.id !== excludeId) {
      throw new DuplicateCategoryError();
    }
  }

  return {
    async createCategory(input) {
      const parsed = parseInput(createCategoryInputSchema, input);
      await ensureUniqueName(parsed.name);
      return categories.create({
        id: createId(),
        name: parsed.name,
        createdAt: now(),
      });
    },
    async getCategory(id) {
      const category = await categories.findById(parseUuid(id));
      if (!category) {
        throw new CategoryNotFoundError();
      }
      return category;
    },
    listCategories() {
      return categories.findAll();
    },
    async updateCategory(id, input) {
      const categoryId = parseUuid(id);
      const existing = await categories.findById(categoryId);
      if (!existing) {
        throw new CategoryNotFoundError();
      }
      const parsed = parseInput(updateCategoryInputSchema, input);
      await ensureUniqueName(parsed.name, existing.id);
      const saved = await categories.update({
        id: existing.id,
        name: parsed.name,
        createdAt: existing.createdAt,
      });
      if (!saved) {
        throw new CategoryNotFoundError();
      }
      return saved;
    },
    async deleteCategory(id) {
      const deleted = await categories.delete(parseUuid(id));
      if (!deleted) {
        throw new CategoryNotFoundError();
      }
    },
  };
}
