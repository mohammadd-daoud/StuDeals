import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/providers/ThemeProvider';

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = 'sparkles-outline',
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: theme.colors.primaryMuted, borderRadius: theme.radius['2xl'] },
        ]}
      >
        <Ionicons name={icon} size={32} color={theme.colors.primary} />
      </View>
      <Text variant="subtitle" weight="bold" align="center" style={{ marginTop: theme.spacing.xl }}>
        {title}
      </Text>
      {description ? (
        <Text
          variant="body"
          muted
          align="center"
          style={{ marginTop: theme.spacing.sm, maxWidth: 280, lineHeight: 22 }}
        >
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          fullWidth={false}
          variant="secondary"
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
