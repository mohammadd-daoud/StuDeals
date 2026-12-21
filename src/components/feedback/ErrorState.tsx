import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/providers/ThemeProvider';
import { getErrorMessage } from '@/utils/errors';

interface ErrorStateProps {
  title?: string;
  message?: string;
  error?: unknown;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  error,
  onRetry,
}: ErrorStateProps) {
  const theme = useTheme();
  const resolved =
    message ?? (error ? getErrorMessage(error) : 'Please check your connection and try again.');

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: theme.colors.dangerSurface, borderRadius: theme.radius['2xl'] },
        ]}
      >
        <Ionicons name="alert-circle-outline" size={32} color={theme.colors.danger} />
      </View>
      <Text variant="subtitle" weight="bold" align="center" style={{ marginTop: theme.spacing.xl }}>
        {title}
      </Text>
      <Text
        variant="body"
        muted
        align="center"
        style={{ marginTop: theme.spacing.sm, maxWidth: 300, lineHeight: 22 }}
      >
        {resolved}
      </Text>
      {onRetry ? (
        <Button
          label="Try again"
          onPress={onRetry}
          fullWidth={false}
          size="sm"
          style={{ marginTop: theme.spacing.xl }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 56 },
  iconWrap: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
});
