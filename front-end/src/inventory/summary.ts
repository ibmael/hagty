import type { Item } from '@/src/domain/item';

export function countUnassigned(items: readonly Item[]): number {
  let count = 0;
  for (const item of items) {
    if (item.locationId === null) {
      count += 1;
    }
  }
  return count;
}

export function countItemsByLocation(items: readonly Item[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (!item.locationId) {
      continue;
    }
    counts.set(item.locationId, (counts.get(item.locationId) ?? 0) + 1);
  }
  return counts;
}

export function countUncategorized(items: readonly Item[]): number {
  let count = 0;
  for (const item of items) {
    if (item.categoryId === null) {
      count += 1;
    }
  }
  return count;
}

export function countItemsByCategory(items: readonly Item[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (!item.categoryId) {
      continue;
    }
    counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);
  }
  return counts;
}

export function recentItems(items: readonly Item[], limit = 5): Item[] {
  return [...items]
    .sort((left, right) => {
      const created = right.createdAt.localeCompare(left.createdAt);
      return created === 0 ? right.id.localeCompare(left.id) : created;
    })
    .slice(0, limit);
}
