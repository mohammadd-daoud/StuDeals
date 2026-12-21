import { forwardRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/providers/ThemeProvider';

import { Text } from './Text';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  helperText?: string;
  secureToggle?: boolean;
  containerStyle?: ViewStyle;
}

// RN 0.88 separates the TextInput component type from its instance type, so a
// ref has to be typed from the instance rather than the component itself.
export const Input = forwardRef<ComponentRef<typeof TextInput>, InputProps>(function Input(
  {
    label,
    error,
    helperText,
    secureToggle = false,
    secureTextEntry,
    containerStyle,
    onFocus,
    onBlur,
    ...rest
  },
  ref,
) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  const bg = focused ? theme.colors.surface : theme.colors.skeleton;
  const borderColor = error ? theme.colors.danger : focused ? theme.colors.primary : 'transparent';

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text variant="caption" weight="semibold" color="textSecondary" style={styles.label}>
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.field,
          {
            backgroundColor: bg,
            borderColor,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <TextInput
          ref={ref}
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry={secureToggle ? !focused && (secureTextEntry ?? true) : secureTextEntry}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, { color: theme.colors.text }]}
          {...rest}
        />
        {secureToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle password visibility"
            hitSlop={8}
            onPress={() => setFocused((v) => !v)}
          >
            <Text variant="caption" color="primary" weight="semibold">
              {secureTextEntry ? 'Show' : 'Hide'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text variant="label" color="danger" style={styles.helper}>
          {error}
        </Text>
      ) : helperText ? (
        <Text variant="label" muted style={styles.helper}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: { width: '100%' },
  label: { marginBottom: 8, marginLeft: 2 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 16,
    minHeight: 54,
  },
  input: { flex: 1, fontSize: 15, paddingVertical: 14 },
  helper: { marginTop: 6, marginLeft: 2 },
});
