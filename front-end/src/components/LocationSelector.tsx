import { ScrollView, StyleSheet } from 'react-native';

import { spacing } from '@/src/theme';

import { FilterChip } from './FilterChip';

export type LocationOption = {
  id: string;
  name: string;
};

type LocationSelectorProps = {
  locations: readonly LocationOption[];
  value: string | null;
  onChange: (locationId: string | null) => void;
};

export function LocationSelector({ locations, value, onChange }: LocationSelectorProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <FilterChip label="Unassigned" selected={value === null} onPress={() => onChange(null)} />
      {locations.map((location) => (
        <FilterChip
          key={location.id}
          label={location.name}
          selected={value === location.id}
          onPress={() => onChange(location.id)}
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
