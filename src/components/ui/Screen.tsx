import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/providers/ThemeProvider';

interface ScreenProps {
  children: ReactNode;
  /** Wrap content in a ScrollView (default false). */
  scroll?: boolean;
  /** Avoid the keyboard (useful for forms). */
  keyboardAvoiding?: boolean;
  /** Safe-area edges to apply. Defaults to all. */
  edges?: readonly Edge[];
  /** Horizontal padding using the theme's `xl` spacing (default true). */
  padded?: boolean;
  contentContainerStyle?: ViewStyle;
  style?: ViewStyle;
}

const DEFAULT_EDGES: readonly Edge[] = ['top', 'bottom', 'left', 'right'];

export function Screen({
  children,
  scroll = false,
  keyboardAvoiding = false,
  edges = DEFAULT_EDGES,
  padded = true,
  contentContainerStyle,
  style,
}: ScreenProps) {
  const theme = useTheme();
  const horizontalPad = padded ? theme.spacing.xl : 0;

  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        { paddingHorizontal: horizontalPad, paddingBottom: theme.spacing.xxl },
        contentContainerStyle,
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, { paddingHorizontal: horizontalPad }, contentContainerStyle]}>
      {children}
    </View>
  );

  const content = keyboardAvoiding ? (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {body}
    </KeyboardAvoidingView>
  ) : (
    body
  );

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.flex, { backgroundColor: theme.colors.background }, style]}
    >
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
