import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Text, type ColorToken } from '@/components/ui';
import { useTheme } from '@/providers';
import type { Category } from '@/types/models';

interface CategoryChipsProps {
  categories: Category[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export function CategoryChips({ categories, selectedId, onSelect }: CategoryChipsProps) {
  const theme = useTheme();

  const chips: { id: string | null; name: string }[] = [
    { id: null, name: 'All' },
    ...categories.map((c) => ({ id: c.id, name: c.name })),
  ];

  // Cycle the three brand tints — blue / gold / slate — so the row has rhythm.
  const tints: { bg: string; fg: ColorToken }[] = [
    { bg: theme.colors.tintBlue, fg: 'primary' },
    { bg: theme.colors.tintGold, fg: 'gold' },
    { bg: theme.colors.tintSlate, fg: 'text' },
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: theme.spacing.sm, paddingVertical: theme.spacing.xs }}
    >
      {chips.map((chip, index) => {
        const active = chip.id === selectedId;
        const tint = tints[index % tints.length]!;
        return (
          <Pressable
            key={chip.id ?? 'all'}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(chip.id)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? theme.colors.primary : tint.bg,
                borderRadius: theme.radius.full,
              },
            ]}
          >
            <Text variant="caption" weight="bold" color={active ? 'onPrimary' : tint.fg}>
              {chip.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
});
