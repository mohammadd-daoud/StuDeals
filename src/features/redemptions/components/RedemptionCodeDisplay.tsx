import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PlateGlow, Text } from '@/components/ui';
import { APP } from '@/constants';
import { useTheme, useToast } from '@/providers';
import type { Redemption } from '@/types/models';

interface Props {
  redemption: Pick<Redemption, 'code' | 'expiresAt'>;
  businessName?: string | null;
}

function secondsLeft(expiresAt: string | null): number {
  if (!expiresAt) return 0;
  return Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

function mmss(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** The counter-facing redemption code: big code, live countdown, instructions. */
export function RedemptionCodeDisplay({ redemption, businessName }: Props) {
  const theme = useTheme();
  const toast = useToast();
  const [remaining, setRemaining] = useState(() => secondsLeft(redemption.expiresAt));

  useEffect(() => {
    const id = setInterval(() => setRemaining(secondsLeft(redemption.expiresAt)), 1000);
    return () => clearInterval(id);
  }, [redemption.expiresAt]);

  const expired = remaining <= 0;

  const copy = async () => {
    await Clipboard.setStringAsync(redemption.code);
    toast.show({ message: 'Code copied', variant: 'success' });
  };

  return (
    <View style={[styles.card, { borderRadius: theme.radius.xl }]}>
      <LinearGradient
        colors={theme.colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <PlateGlow intensity={0.08} />

      <Text
        variant="label"
        weight="bold"
        style={{ color: 'rgba(255,255,255,0.75)', letterSpacing: 1.5 }}
      >
        {APP.name.toUpperCase()} REDEMPTION CODE
      </Text>

      <Pressable onPress={copy} accessibilityLabel="Copy code" style={styles.codeWrap}>
        <Text variant="display" weight="bold" style={styles.code}>
          {redemption.code}
        </Text>
        <Ionicons name="copy-outline" size={20} color="rgba(255,255,255,0.8)" />
      </Pressable>

      {businessName ? (
        <Text variant="body" weight="semibold" style={{ color: '#FFFFFF', opacity: 0.9 }}>
          {businessName}
        </Text>
      ) : null}

      <View style={styles.timerRow}>
        <Ionicons
          name={expired ? 'close-circle' : 'time'}
          size={16}
          color={expired ? '#E0868F' : '#FFFFFF'}
        />
        <Text variant="body" weight="bold" style={{ color: expired ? '#E0868F' : '#FFFFFF' }}>
          {expired ? 'Expired' : `Valid for ${mmss(remaining)}`}
        </Text>
      </View>

      <View style={[styles.instruction, { borderRadius: theme.radius.md }]}>
        <Ionicons name="storefront-outline" size={16} color="#FFFFFF" />
        <Text variant="caption" weight="semibold" style={{ color: '#FFFFFF', flex: 1 }}>
          Show this code at the counter to claim your discount.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden', padding: 24, gap: 12, alignItems: 'center' },
  codeWrap: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  code: { color: '#D3AA6C', letterSpacing: 3, fontSize: 34 },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  instruction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 4,
  },
});
