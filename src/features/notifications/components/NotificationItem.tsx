import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useTheme } from '@/providers';
import type { AppNotification, NotificationType } from '@/types/models';
import { formatRelative } from '@/utils/format';

const ICONS: Record<NotificationType, keyof typeof Ionicons.glyphMap> = {
  verification: 'shield-checkmark',
  offer: 'pricetag',
  redemption: 'ticket',
  system: 'information-circle',
};

/** Type-coloured icon chips: blue for verification, gold for deals, slate for the rest. */
type ChipColors = {
  bg: 'tintGold' | 'tintSlate' | 'tintBlue' | 'skeleton';
  fg: 'gold' | 'text' | 'primary' | 'textSecondary';
};
const CHIP: Record<NotificationType, ChipColors> = {
  verification: { bg: 'tintBlue', fg: 'primary' },
  offer: { bg: 'tintGold', fg: 'gold' },
  redemption: { bg: 'tintSlate', fg: 'text' },
  system: { bg: 'skeleton', fg: 'textSecondary' },
};

interface Props {
  notification: AppNotification;
  onPress: () => void;
}

export function NotificationItem({ notification, onPress }: Props) {
  const theme = useTheme();
  const unread = notification.readAt === null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: unread ? theme.colors.primaryMuted : theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.iconWrap,
          {
            backgroundColor: theme.colors[CHIP[notification.type].bg],
            borderRadius: theme.radius.full,
          },
        ]}
      >
        <Ionicons
          name={ICONS[notification.type]}
          size={18}
          color={theme.colors[CHIP[notification.type].fg]}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="body" weight="semibold" numberOfLines={1}>
          {notification.title}
        </Text>
        {notification.body ? (
          <Text variant="caption" muted numberOfLines={2} style={{ marginTop: 2 }}>
            {notification.body}
          </Text>
        ) : null}
        <Text variant="label" muted style={{ marginTop: 4 }}>
          {formatRelative(notification.createdAt)}
        </Text>
      </View>
      {unread ? <View style={[styles.dot, { backgroundColor: theme.colors.primary }]} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconWrap: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
});
