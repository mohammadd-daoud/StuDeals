import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/ui';
import { APP } from '@/constants';

/**
 * Cold-start brand reveal.
 *
 * The idea comes from the name itself: STUDEALS is STU + DEALS, already split
 * white/gold in the wordmark. The intro is that split resolving — the halves
 * arrive from opposite sides, meet, and a gold rule draws underneath.
 *
 * Deliberately one idea and nothing else: no particles, no glow, no spring.
 * Everything is eased timing, matching the decision made across the rest of the
 * app that springs read as playful rather than considered.
 *
 * The background is the exact charcoal of the native splash screen, so the
 * handoff from it is invisible rather than a flash.
 */

/** Must match `expo-splash-screen`'s backgroundColor in app.json. */
const PLATE = '#2A303A';
const GOLD = '#D3AA6C';

const LOGO_IN = 300;
const TEXT_DELAY = 220;
const TEXT_IN = 360;
const RULE_DELAY = 520;
const RULE_IN = 240;
const HOLD = 820;
const FADE_OUT = 300;

/** How far each half of the wordmark travels before meeting. */
const TRAVEL = 14;
const RULE_WIDTH = 44;

const EASE = Easing.out(Easing.cubic);

interface AppIntroProps {
  onDone: () => void;
}

export function AppIntro({ onDone }: AppIntroProps) {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  const logo = useSharedValue(0);
  const text = useSharedValue(0);
  const rule = useSharedValue(0);
  const veil = useSharedValue(1);

  // Resolve the accessibility preference before animating; a user who has asked
  // the system for less motion should get a plain fade, not a reveal.
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {
        if (active) setReduceMotion(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion === null) return;

    // The native splash is identical charcoal, so dropping it now is seamless.
    SplashScreen.hideAsync().catch(() => {});

    const finish = () => {
      'worklet';
      runOnJS(onDone)();
    };

    if (reduceMotion) {
      logo.value = 1;
      text.value = 1;
      rule.value = 1;
      veil.value = withDelay(
        600,
        withTiming(0, { duration: FADE_OUT }, (done) => {
          if (done) finish();
        }),
      );
      return;
    }

    logo.value = withTiming(1, { duration: LOGO_IN, easing: EASE });
    text.value = withDelay(TEXT_DELAY, withTiming(1, { duration: TEXT_IN, easing: EASE }));
    rule.value = withDelay(RULE_DELAY, withTiming(1, { duration: RULE_IN, easing: EASE }));
    veil.value = withDelay(
      HOLD,
      withTiming(0, { duration: FADE_OUT, easing: Easing.inOut(Easing.quad) }, (done) => {
        if (done) finish();
      }),
    );
  }, [reduceMotion, logo, text, rule, veil, onDone]);

  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logo.value,
    // A very shallow scale — enough to feel like it settles, not like it pops.
    transform: [{ scale: 0.94 + logo.value * 0.06 }],
  }));

  const leadStyle = useAnimatedStyle(() => ({
    opacity: text.value,
    transform: [{ translateX: -TRAVEL * (1 - text.value) }],
  }));

  const tailStyle = useAnimatedStyle(() => ({
    opacity: text.value,
    transform: [{ translateX: TRAVEL * (1 - text.value) }],
  }));

  const ruleStyle = useAnimatedStyle(() => ({
    width: RULE_WIDTH * rule.value,
    opacity: rule.value,
  }));

  // Reuse the wordmark's own split so the two stay in step if the name changes.
  const name = APP.name;
  const splitAt = name.toUpperCase().indexOf('DEAL');
  const lead = splitAt > 0 ? name.slice(0, splitAt) : name;
  const tail = splitAt > 0 ? name.slice(splitAt) : '';

  return (
    <Animated.View style={[styles.veil, veilStyle]}>
      {/* Tapping skips straight to the app — an intro should never feel like a
          wait, however short. */}
      <Pressable style={styles.fill} onPress={onDone} accessibilityRole="button">
        <View style={styles.center}>
          <Animated.View style={logoStyle}>
            <View style={styles.logoPlate}>
              <Animated.Image
                source={require('../../../assets/images/icon.png')}
                style={styles.logo}
                accessibilityIgnoresInvertColors
              />
            </View>
          </Animated.View>

          <View style={styles.word}>
            <Animated.View style={leadStyle}>
              <Text variant="display" weight="bold" style={styles.lead}>
                {lead}
              </Text>
            </Animated.View>
            <Animated.View style={tailStyle}>
              <Text variant="display" weight="bold" style={styles.tail}>
                {tail}
              </Text>
            </Animated.View>
          </View>

          <Animated.View style={[styles.rule, ruleStyle]} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // RN 0.88 dropped StyleSheet.absoluteFillObject, so the edges are spelled out.
  veil: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: PLATE,
    zIndex: 100,
  },
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 },
  logoPlate: { borderRadius: 22, overflow: 'hidden' },
  logo: { width: 92, height: 92 },
  word: { flexDirection: 'row', alignItems: 'baseline' },
  lead: { color: '#FFFFFF', letterSpacing: 3 },
  tail: { color: GOLD, letterSpacing: 3 },
  rule: { height: 2, borderRadius: 1, backgroundColor: GOLD },
});
