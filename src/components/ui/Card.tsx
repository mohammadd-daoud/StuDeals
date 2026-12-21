import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/providers/ThemeProvider';
import { shadows } from '@/theme';

interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  padded?: boolean;
  elevated?: boolean;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export function Card({
  children,
  onPress,
  padded = true,
  elevated = true,
  style,
  accessibilityLabel,
}: CardProps) {
  const theme = useTheme();

  const cardStyle: ViewStyle = {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: padded ? theme.spacing.xl : 0,
    ...(elevated && theme.scheme === 'light' ? shadows.sm : null),
    ...(theme.scheme === 'dark'
      ? { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.border }
      : null),
  };

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [cardStyle, { opacity: pressed ? 0.92 : 1 }, style]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View accessibilityLabel={accessibilityLabel} style={[cardStyle, style]}>
      {children}
    </View>
  );
}
