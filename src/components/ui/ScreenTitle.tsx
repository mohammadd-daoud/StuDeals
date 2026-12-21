import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/providers/ThemeProvider';

import { Text } from './Text';

interface ScreenTitleProps {
  title: string;
}

/** Bold screen heading with the STUDEALS gold signature stripe. */
export function ScreenTitle({ title }: ScreenTitleProps) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      <Text variant="title" weight="bold">
        {title}
      </Text>
      <LinearGradient
        colors={theme.colors.accentGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.stripe}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start', gap: 6 },
  stripe: { height: 5, width: 44, borderRadius: 3 },
});
