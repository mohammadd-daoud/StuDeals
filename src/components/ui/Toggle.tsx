import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/providers/ThemeProvider';

interface ToggleProps {
  value: boolean;
  onToggle: (value: boolean) => void;
}

/** Minimal animated on/off switch, themed with the brand primary. */
export function Toggle({ value, onToggle }: ToggleProps) {
  const theme = useTheme();
  const progress = useDerivedValue(() => withTiming(value ? 1 : 0, { duration: 160 }));

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * 20 }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onToggle(!value)}
      style={[
        styles.track,
        { backgroundColor: value ? theme.colors.primary : theme.colors.border },
      ]}
    >
      <Animated.View style={[styles.knob, knobStyle]}>
        <View style={styles.knobInner} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 48, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center' },
  knob: { width: 22, height: 22 },
  knobInner: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
