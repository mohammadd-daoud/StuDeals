import { StyleSheet, View } from 'react-native';

/**
 * The soft glow on charcoal plate surfaces (hero card, student card, redemption
 * code).
 *
 * One rule, and it is what keeps these from reading as clutter: the shapes
 * bleed off the card's edges and frame the content — they never float behind
 * it. Both circles are pushed far enough past the bounds that only a shallow
 * arc shows in a corner.
 *
 * Both sit on the RIGHT. Every plate surface in this app is left-aligned —
 * avatar, greeting, name — so the left half stays clean. The previous
 * bottom-left circle cut straight through the profile photo, which is exactly
 * the failure this placement rules out.
 *
 * Sizes are deliberately fixed rather than relative: they are tuned so the
 * visible arc lands in the corner for any plate between roughly 160 and 300
 * points tall, which covers every surface that uses this.
 */

interface PlateGlowProps {
  /** Opacity of the larger arc. The second is drawn at two thirds of it. */
  intensity?: number;
}

export function PlateGlow({ intensity = 0.06 }: PlateGlowProps) {
  return (
    <>
      <View
        style={[styles.orb, styles.topRight, { backgroundColor: `rgba(255,255,255,${intensity})` }]}
        pointerEvents="none"
      />
      <View
        style={[
          styles.orb,
          styles.bottomRight,
          { backgroundColor: `rgba(255,255,255,${intensity * 0.66})` },
        ]}
        pointerEvents="none"
      />
    </>
  );
}

const styles = StyleSheet.create({
  orb: { position: 'absolute', borderRadius: 999 },
  // Only the lower-left quadrant of each circle lands on the card.
  topRight: { width: 210, height: 210, top: -120, right: -70 },
  bottomRight: { width: 160, height: 160, bottom: -95, right: -55 },
});
