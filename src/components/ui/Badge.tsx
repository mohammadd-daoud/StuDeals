import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/providers/ThemeProvider';

import { Text, type ColorToken } from './Text';

export type BadgeTone =
  | 'neutral'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'accent'
  | 'gold';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  style?: ViewStyle;
}

export function Badge({ label, tone = 'neutral', style }: BadgeProps) {
  const theme = useTheme();

  const toneMap: Record<BadgeTone, { bg: string; fg: ColorToken }> = {
    neutral: { bg: theme.colors.skeleton, fg: 'textSecondary' },
    primary: { bg: theme.colors.primaryMuted, fg: 'primary' },
    success: { bg: theme.colors.successSurface, fg: 'success' },
    warning: { bg: theme.colors.warningSurface, fg: 'warning' },
    danger: { bg: theme.colors.dangerSurface, fg: 'danger' },
    accent: { bg: theme.colors.accentMuted, fg: 'accent' },
    gold: { bg: theme.colors.goldMuted, fg: 'gold' },
  };
  const { bg, fg } = toneMap[tone];

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderRadius: theme.radius.full }, style]}>
      <Text variant="label" weight="bold" color={fg} style={{ letterSpacing: 0.3 }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
