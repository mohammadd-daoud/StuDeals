import { ActivityIndicator, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/providers/ThemeProvider';

import { Text } from './Text';

interface LoaderProps {
  /** Center within the available space (default true). */
  fullscreen?: boolean;
  size?: 'small' | 'large';
  label?: string;
  color?: string;
  style?: ViewStyle;
}

export function Loader({ fullscreen = true, size = 'large', label, color, style }: LoaderProps) {
  const theme = useTheme();
  return (
    <View style={[fullscreen ? styles.fullscreen : styles.inline, style]}>
      <ActivityIndicator size={size} color={color ?? theme.colors.primary} />
      {label ? (
        <Text variant="caption" muted style={{ marginTop: theme.spacing.sm }}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fullscreen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  inline: { alignItems: 'center', justifyContent: 'center' },
});
