import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/providers/ThemeProvider';

import { Text } from './Text';

interface ListRowProps {
  icon?: keyof typeof Ionicons.glyphMap;
  label: string;
  rightText?: string;
  onPress?: () => void;
  showChevron?: boolean;
  destructive?: boolean;
}

export function ListRow({
  icon,
  label,
  rightText,
  onPress,
  showChevron = true,
  destructive = false,
}: ListRowProps) {
  const theme = useTheme();
  const iconBg = destructive ? theme.colors.dangerSurface : theme.colors.primaryMuted;
  const iconColor = destructive ? theme.colors.danger : theme.colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed && onPress ? 0.7 : 1 }]}
    >
      <View style={styles.left}>
        {icon ? (
          <View
            style={[styles.iconWrap, { backgroundColor: iconBg, borderRadius: theme.radius.sm }]}
          >
            <Ionicons name={icon} size={18} color={iconColor} />
          </View>
        ) : null}
        <Text variant="body" weight="medium" color={destructive ? 'danger' : 'text'}>
          {label}
        </Text>
      </View>
      <View style={styles.right}>
        {rightText ? (
          <Text variant="caption" muted>
            {rightText}
          </Text>
        ) : null}
        {showChevron && onPress ? (
          <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconWrap: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
