import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/providers/ThemeProvider';
import { shadows } from '@/theme';

import { Avatar } from './Avatar';
import type { BadgeTone } from './Badge';
import { BrandLogo } from './BrandLogo';
import { PlateGlow } from './PlateGlow';
import { Text } from './Text';
import { Wordmark } from './Wordmark';

interface ProfileCardProps {
  avatarUri?: string | null;
  fullName: string;
  email: string | null;
  university: string | null;
  verificationLabel: string;
  verificationTone: BadgeTone;
  onAvatarPress?: () => void;
}

export function ProfileCard({
  avatarUri,
  fullName,
  email,
  university,
  verificationLabel,
  verificationTone,
  onAvatarPress,
}: ProfileCardProps) {
  const theme = useTheme();
  const [flipped, setFlipped] = useState(false);
  const rotation = useSharedValue(0);

  const toggle = () => {
    const next = !flipped;
    setFlipped(next);
    rotation.value = withTiming(next ? 180 : 0, { duration: 500 });
  };

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1200 },
      { rotateY: `${interpolate(rotation.value, [0, 180], [0, 180])}deg` },
    ],
    backfaceVisibility: 'hidden',
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1200 },
      { rotateY: `${interpolate(rotation.value, [0, 180], [180, 360])}deg` },
    ],
    backfaceVisibility: 'hidden',
  }));

  const cardBase = {
    borderRadius: theme.radius.xl,
    overflow: 'hidden' as const,
  };

  const isVerified = verificationTone === 'success';

  const statusChipStyle = [
    styles.statusChip,
    {
      backgroundColor: isVerified ? 'rgba(211,170,108,0.22)' : 'rgba(255,255,255,0.15)',
    },
  ];

  return (
    <View style={[styles.container, shadows.plate]}>
      {/* ── FRONT ── */}
      <Animated.View
        style={[styles.face, cardBase, frontStyle]}
        pointerEvents={flipped ? 'none' : 'auto'}
      >
        <LinearGradient
          colors={theme.colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <PlateGlow />

        {/* Top row — taps here flip the card */}
        <Pressable onPress={toggle} style={styles.frontTop}>
          <View style={styles.brandRow}>
            <BrandLogo size={32} radius={10} />
            <View>
              <Wordmark variant="caption" letterSpacing={0.8} />
              <Text variant="label" color="onPlate" style={{ opacity: 0.5 }}>
                Student Card
              </Text>
            </View>
          </View>
          <View style={statusChipStyle}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isVerified ? '#D3AA6C' : 'rgba(255,255,255,0.5)' },
              ]}
            />
            <Text
              variant="label"
              weight="bold"
              style={{ color: isVerified ? '#E3C489' : 'rgba(255,255,255,0.7)' }}
            >
              {verificationLabel}
            </Text>
          </View>
        </Pressable>

        {/* Center row: avatar (change pic) + info (flip) side by side, no overlap */}
        <View style={styles.frontCenter}>
          <Pressable onPress={onAvatarPress} accessibilityLabel="Change profile photo">
            <View style={styles.avatarRing}>
              <Avatar uri={avatarUri} name={fullName} size={72} />
              {onAvatarPress ? (
                <View style={styles.cameraBadge}>
                  <Ionicons name="camera" size={10} color="#FFFFFF" />
                </View>
              ) : null}
            </View>
          </Pressable>

          <Pressable onPress={toggle} style={styles.frontInfo}>
            <Text variant="heading" weight="bold" color="onPlate">
              {fullName}
            </Text>
            {university ? (
              <View style={styles.uniRow}>
                <Ionicons name="school" size={13} color="rgba(255,255,255,0.6)" />
                <Text variant="caption" weight="medium" color="onPlate" style={{ opacity: 0.75 }}>
                  {university}
                </Text>
              </View>
            ) : null}
            {email ? (
              <Text
                variant="label"
                color="onPlate"
                numberOfLines={1}
                style={{ opacity: 0.5, marginTop: 2 }}
              >
                {email}
              </Text>
            ) : null}
          </Pressable>
        </View>

        {/* Bottom row — taps here flip the card */}
        <Pressable onPress={toggle} style={styles.frontBottom}>
          <View style={styles.chipStripe} />
          <View style={styles.flipHint}>
            <Ionicons name="swap-horizontal-outline" size={11} color="rgba(255,255,255,0.35)" />
            <Text variant="label" color="onPlate" style={{ opacity: 0.35 }}>
              Tap to flip
            </Text>
          </View>
        </Pressable>
      </Animated.View>

      {/* ── BACK ── */}
      <Animated.View
        style={[styles.face, cardBase, backStyle]}
        pointerEvents={flipped ? 'auto' : 'none'}
      >
        <Pressable onPress={toggle} style={StyleSheet.absoluteFill}>
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: theme.colors.surface,
                borderWidth: 1,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.xl,
              },
            ]}
          />
          <LinearGradient
            colors={theme.colors.brandGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.backStrip}
          />

          <View style={styles.backContent}>
            <View style={styles.backHeader}>
              <Text variant="label" color="primary" weight="bold" style={{ letterSpacing: 1.5 }}>
                STUDENT DETAILS
              </Text>
              <BrandLogo size={24} radius={7} />
            </View>

            <View style={styles.backFields}>
              <BackField icon="person" label="Full Name" value={fullName} theme={theme} />
              <View style={[styles.divider, { backgroundColor: theme.colors.borderLight }]} />
              <BackField icon="mail" label="Email" value={email ?? 'Not set'} mono theme={theme} />
              <View style={[styles.divider, { backgroundColor: theme.colors.borderLight }]} />
              <BackField
                icon="school"
                label="University"
                value={university ?? 'Not set'}
                theme={theme}
              />
            </View>

            <View style={styles.backFooter}>
              <View
                style={[
                  styles.statusChip,
                  {
                    backgroundColor: isVerified
                      ? theme.colors.successSurface
                      : theme.colors.warningSurface,
                  },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isVerified ? theme.colors.success : theme.colors.warning,
                    },
                  ]}
                />
                <Text variant="label" weight="bold" color={isVerified ? 'success' : 'warning'}>
                  {verificationLabel}
                </Text>
              </View>
              <View style={styles.flipHint}>
                <Ionicons name="swap-horizontal-outline" size={11} color={theme.colors.textMuted} />
                <Text variant="label" muted>
                  Tap to flip
                </Text>
              </View>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function BackField({
  icon,
  label,
  value,
  mono,
  theme,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  mono?: boolean;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <View style={styles.backRow}>
      <View style={[styles.fieldIcon, { backgroundColor: theme.colors.primaryMuted }]}>
        <Ionicons name={icon} size={14} color={theme.colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="label" color="textMuted" style={{ letterSpacing: 0.3 }}>
          {label.toUpperCase()}
        </Text>
        <Text
          variant="body"
          weight="semibold"
          numberOfLines={1}
          style={mono ? { fontVariant: ['tabular-nums'] } : undefined}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 260 },
  face: { position: 'absolute', width: '100%', height: '100%' },

  frontTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  frontCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 18,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  frontInfo: { flex: 1, gap: 2 },
  uniRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  frontBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  chipStripe: {
    width: 40,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  flipHint: { flexDirection: 'row', alignItems: 'center', gap: 4 },

  backStrip: { height: 5 },
  backContent: { flex: 1, padding: 20, justifyContent: 'space-between' },
  backHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backFields: { gap: 0 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  fieldIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 40 },
  backFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
