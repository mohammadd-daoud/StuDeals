import type { ReactNode } from 'react';
import { Modal as RNModal, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/providers/ThemeProvider';

import { Text } from './Text';

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/** Themed bottom-sheet modal with an animated backdrop and slide-up sheet. */
export function Modal({ visible, onClose, title, children }: ModalProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <RNModal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      {visible ? (
        <View style={styles.root}>
          <Animated.View
            entering={FadeIn.duration(180)}
            exiting={FadeOut.duration(180)}
            style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.overlay }]}
          >
            <Pressable
              accessibilityLabel="Close"
              style={StyleSheet.absoluteFill}
              onPress={onClose}
            />
          </Animated.View>

          <Animated.View
            entering={SlideInDown.duration(220).easing(Easing.out(Easing.quad))}
            exiting={SlideOutDown.duration(160)}
            style={[
              styles.sheet,
              {
                backgroundColor: theme.colors.surface,
                borderTopLeftRadius: theme.radius.xl,
                borderTopRightRadius: theme.radius.xl,
                paddingBottom: insets.bottom + theme.spacing.lg,
              },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
            {title ? (
              <Text variant="subtitle" style={{ marginBottom: theme.spacing.md }}>
                {title}
              </Text>
            ) : null}
            {children}
          </Animated.View>
        </View>
      ) : null}
    </RNModal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: { paddingHorizontal: 24, paddingTop: 12 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 16 },
});
