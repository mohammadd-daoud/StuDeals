import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/providers/ThemeProvider';

import { Text } from './Text';

export type SectionTint = 'blue' | 'gold' | 'slate';

interface SectionHeaderProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  /** Which of the three brand tints backs the icon tile. */
  tint?: SectionTint;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * A section title with a soft tinted icon tile.
 *
 * Gives each band an anchor so a scrolling page reads as distinct chapters
 * rather than one long list. The tile only ever uses the existing brand tints —
 * no new colour is introduced.
 */
export function SectionHeader({
  title,
  icon,
  tint = 'blue',
  actionLabel,
  onAction,
}: SectionHeaderProps) {
  const theme = useTheme();

  const tile =
    tint === 'gold'
      ? { bg: theme.colors.tintGold, fg: theme.colors.gold }
      : tint === 'slate'
        ? { bg: theme.colors.tintSlate, fg: theme.colors.textSecondary }
        : { bg: theme.colors.tintBlue, fg: theme.colors.primary };

  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <View style={[styles.tile, { backgroundColor: tile.bg, borderRadius: theme.radius.sm }]}>
          <Ionicons name={icon} size={17} color={tile.fg} />
        </View>
        <Text variant="subtitle" weight="bold" numberOfLines={1} style={{ flex: 1 }}>
          {title}
        </Text>
      </View>

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={8}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Text variant="caption" weight="semibold" color="primary">
            {actionLabel}
          </Text>
          <Ionicons name="chevron-forward" size={13} color={theme.colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  tile: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
