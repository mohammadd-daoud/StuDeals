import { Ionicons } from '@expo/vector-icons';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/providers/ThemeProvider';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastOptions {
  message: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  show: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

interface ActiveToast extends Required<Omit<ToastOptions, 'duration'>> {
  id: number;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  const show = useCallback(({ message, variant = 'info', duration = 3000 }: ToastOptions) => {
    if (timeout.current) clearTimeout(timeout.current);
    counter.current += 1;
    setToast({ id: counter.current, message, variant });
    timeout.current = setTimeout(() => setToast(null), duration);
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ show }), [show]);

  // One charcoal surface for every toast — the variant reads from a small
  // indicator + icon rather than a coloured background.
  const indicator =
    toast?.variant === 'success'
      ? { color: '#D3AA6C', icon: 'checkmark-circle' as const }
      : toast?.variant === 'error'
        ? { color: '#E0868F', icon: 'alert-circle' as const }
        : { color: '#6FB2F3', icon: 'information-circle' as const };

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <Animated.View
          key={toast.id}
          entering={FadeInDown.duration(200).easing(Easing.out(Easing.quad))}
          exiting={FadeOutDown.duration(140)}
          pointerEvents="none"
          style={[
            styles.toast,
            {
              bottom: insets.bottom + theme.spacing.lg,
              backgroundColor: theme.colors.plate,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <View style={styles.row}>
            <Ionicons name={indicator.icon} size={18} color={indicator.color} />
            <Text variant="caption" weight="semibold" style={{ color: '#FFFFFF', flex: 1 }}>
              {toast.message}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
    elevation: 6,
    shadowColor: '#1A1E26',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
