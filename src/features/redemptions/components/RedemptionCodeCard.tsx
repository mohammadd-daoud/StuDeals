import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { useTheme, useToast } from '@/providers';
import type { Redemption } from '@/types/models';
import { formatExpiry } from '@/utils/format';

import { redemptionStatusMeta } from '../utils';

interface Props {
  redemption: Pick<Redemption, 'code' | 'status' | 'expiresAt'>;
}

export function RedemptionCodeCard({ redemption }: Props) {
  const theme = useTheme();
  const toast = useToast();
  const meta = redemptionStatusMeta(redemption.status, redemption.expiresAt);

  const copy = async () => {
    await Clipboard.setStringAsync(redemption.code);
    toast.show({ message: 'Code copied to clipboard', variant: 'success' });
  };

  return (
    <Card>
      <View style={styles.row}>
        <Text variant="label" muted weight="semibold">
          YOUR CODE
        </Text>
        <Badge label={meta.label} tone={meta.tone} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Copy redemption code"
        onPress={copy}
        style={[
          styles.codeBox,
          {
            borderColor: theme.colors.border,
            borderRadius: theme.radius.md,
            marginTop: theme.spacing.md,
          },
        ]}
      >
        <Text variant="heading" weight="bold" style={{ letterSpacing: 2 }}>
          {redemption.code}
        </Text>
        <Ionicons name="copy-outline" size={20} color={theme.colors.textMuted} />
      </Pressable>

      <Text variant="caption" muted style={{ marginTop: theme.spacing.md }}>
        {formatExpiry(redemption.expiresAt)} · Show this code at checkout.
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
});
