import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/providers/ThemeProvider';
import { shadows } from '@/theme';

import { Text } from './Text';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  style?: ViewStyle;
  accessibilityHint?: string;
}

const SIZE_STYLE: Record<
  ButtonSize,
  { height: number; paddingHorizontal: number; fontSize: number }
> = {
  sm: { height: 44, paddingHorizontal: 20, fontSize: 14 },
  md: { height: 52, paddingHorizontal: 26, fontSize: 15 },
  lg: { height: 58, paddingHorizontal: 30, fontSize: 16 },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = true,
  leftIcon,
  style,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const sizing = SIZE_STYLE[size];
  const isInteractive = !disabled && !loading;
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const isGradient = variant === 'primary' || variant === 'accent';

  const fg: 'onPrimary' | 'text' | 'primary' =
    variant === 'secondary' ? 'text' : variant === 'ghost' ? 'primary' : 'onPrimary';

  const solidBg =
    variant === 'secondary'
      ? theme.colors.surface
      : variant === 'ghost'
        ? 'transparent'
        : variant === 'danger'
          ? theme.colors.danger
          : 'transparent';

  const borderColor = variant === 'secondary' ? theme.colors.border : 'transparent';

  const glow =
    variant === 'primary' ? shadows.lg : variant === 'accent' ? shadows.accentGlow : null;

  const gradientColors =
    variant === 'accent' ? theme.colors.accentGradient : theme.colors.brandGradient;

  const spinnerColor =
    variant === 'accent'
      ? '#1A1E26'
      : variant === 'primary' || variant === 'danger'
        ? '#FFFFFF'
        : theme.colors.primary;

  const content = loading ? (
    <ActivityIndicator size="small" color={spinnerColor} />
  ) : (
    <View style={styles.content}>
      {leftIcon ? <View style={{ marginRight: theme.spacing.sm }}>{leftIcon}</View> : null}
      <Text
        variant="body"
        weight="bold"
        color={fg}
        style={[
          { fontSize: sizing.fontSize, letterSpacing: 0.3 },
          variant === 'primary' || variant === 'danger' ? { color: '#FFFFFF' } : null,
          // Gold is a light surface — it needs ink, not white.
          variant === 'accent' ? { color: '#1A1E26' } : null,
        ]}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <Animated.View
      style={[
        animatedStyle,
        { alignSelf: fullWidth ? 'stretch' : 'flex-start' },
        isInteractive ? glow : null,
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !isInteractive, busy: loading }}
        accessibilityHint={accessibilityHint}
        disabled={!isInteractive}
        onPress={onPress}
        onPressIn={() => {
          scale.value = withTiming(0.97, { duration: 80 });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, { duration: 140 });
        }}
        style={[
          styles.base,
          {
            height: sizing.height,
            borderRadius: theme.radius.full,
            borderColor,
            borderWidth: variant === 'secondary' ? 1 : 0,
            opacity: isInteractive ? 1 : 0.45,
            backgroundColor: isGradient ? 'transparent' : solidBg,
          },
        ]}
      >
        {isGradient ? (
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0.5 }}
            style={[StyleSheet.absoluteFill, { borderRadius: theme.radius.full }]}
          />
        ) : null}
        <View style={{ paddingHorizontal: sizing.paddingHorizontal }}>{content}</View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
