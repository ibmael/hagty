import { ScrollView, StyleSheet } from 'react-native';

import { spacing } from '@/src/theme';

import { FilterChip } from './FilterChip';

export type CategoryOption = {
  id: string;
  name: string;
};

type CategorySelectorProps = {
  categories: readonly CategoryOption[];
  value: string | null;
  onChange: (categoryId: string | null) => void;
};

export function CategorySelector({ categories, value, onChange }: CategorySelectorProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <FilterChip label="Uncategorized" selected={value === null} onPress={() => onChange(null)} />
      {categories.map((category) => (
        <FilterChip
          key={category.id}
          label={category.name}
          selected={value === category.id}
          onPress={() => onChange(category.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
