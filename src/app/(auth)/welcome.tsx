import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLogo, Text, Wordmark } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useTheme } from '@/providers';

const PERKS = [
  { icon: 'shield-checkmark-outline' as const, label: 'Verify once, save everywhere' },
  { icon: 'pricetags-outline' as const, label: 'Exclusive student-only deals' },
  { icon: 'flash-outline' as const, label: 'Instant redemption codes' },
];

/**
 * The first screen of the app.
 *
 * Deliberately still: two eased fades, no springs, nothing looping. The brand
 * carries the screen — charcoal plate, gold rule, and the wordmark — rather
 * than motion. Every decorative element that moved on its own was removed.
 */
export default function WelcomeScreen() {
  const router = useRouter();
  const theme = useTheme();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={theme.colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safe}>
        <Animated.View
          entering={FadeIn.duration(420).easing(Easing.out(Easing.quad))}
          style={styles.content}
        >
          <BrandLogo size={80} radius={22} />

          <View style={styles.brand}>
            <Wordmark variant="title" letterSpacing={3} />
            <View style={styles.rule} />
            <Text
              variant="label"
              weight="semibold"
              color="onPlate"
              align="center"
              style={styles.eyebrow}
            >
              STUDENT DISCOUNTS · LEBANON
            </Text>
          </View>

          <View style={styles.panel}>
            {PERKS.map((perk, index) => (
              <Fragment key={perk.label}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <View style={styles.perkRow}>
                  <Ionicons name={perk.icon} size={18} color="#D3AA6C" />
                  <Text
                    variant="body"
                    weight="medium"
                    color="onPlate"
                    style={{ flex: 1, opacity: 0.92 }}
                  >
                    {perk.label}
                  </Text>
                </View>
              </Fragment>
            ))}
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeIn.duration(420).delay(140).easing(Easing.out(Easing.quad))}
          style={styles.actions}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(ROUTES.auth.register)}
            style={({ pressed }) => [styles.primaryBtn, { opacity: pressed ? 0.9 : 1 }]}
          >
            <Text variant="body" weight="bold" style={styles.primaryLabel}>
              Get started
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(ROUTES.auth.login)}
            style={({ pressed }) => [styles.ghostBtn, { opacity: pressed ? 0.75 : 1 }]}
          >
            <Text variant="body" weight="semibold" color="onPlate" style={{ fontSize: 15 }}>
              I already have an account
            </Text>
          </Pressable>

          <Text variant="label" color="onPlate" align="center" style={{ opacity: 0.45 }}>
            Free for verified students
          </Text>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: {
    flex: 1,
    paddingHorizontal: 28,
    paddingBottom: 20,
    justifyContent: 'space-between',
  },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 30 },

  brand: { alignItems: 'center', gap: 14 },
  /** The one flourish on the screen: a short gold rule under the wordmark. */
  rule: { width: 40, height: 2, borderRadius: 1, backgroundColor: '#D3AA6C' },
  eyebrow: { opacity: 0.5, letterSpacing: 2 },

  panel: {
    alignSelf: 'stretch',
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 18,
  },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.12)' },

  actions: { gap: 12 },
  primaryBtn: {
    height: 54,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: { color: '#1A1E26', fontSize: 15, letterSpacing: 0.3 },
  ghostBtn: {
    height: 54,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
});
