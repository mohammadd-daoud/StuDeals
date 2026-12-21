import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/providers/ThemeProvider';

/**
 * The soft seam between two full-width bands.
 *
 * Instead of stacking sections on one flat colour, the page alternates between
 * two very close tones and joins them with a shallow arc that rises in the
 * middle. It is the whole trick: the eye reads a gentle horizon rather than a
 * hard edge, and the page stops feeling like a single sheet of paper.
 *
 * Colour is never invented here — callers pass a token, so the existing palette
 * is untouched. `tintOpacity` only thins what they pass.
 */

/**
 * Total SVG height. A quadratic curve peaks halfway between its endpoints and
 * its control point, so the visible rise is half of this — 24pt at the default.
 */
const ARC_HEIGHT = 48;

/**
 * The wash used for background bands, resolved per colour scheme.
 *
 * `border` is the one token that lands a usable distance from the page colour
 * in BOTH schemes: in light it is a shade darker than the background, in dark a
 * shade lighter — so the wash reads as haze either way. `tintSlate` was the
 * wrong pick, sitting ~4% off the page colour in light and near-invisible in
 * dark, which is why the bands kept disappearing no matter how the opacity was
 * tuned.
 */
export function useBandTint(): { color: string; opacity: number } {
  const theme = useTheme();

  // Dark mode shades DOWN, light mode shades DOWN too — the band is always a
  // step darker than the page it sits on.
  //
  // It used to tint dark mode with `border`, which is lighter than the page.
  // That pushed banded rows to #21252F while cards sit at #21262F, so a card
  // vanished into the band entirely and the whole row read as one dark slab.
  // Shading with black keeps cards clearly on top in both schemes.
  if (theme.scheme === 'dark') {
    return { color: '#000000', opacity: 0.22 };
  }

  // `border` is strong enough that a low alpha still lands ~4% off the page
  // colour: present without announcing itself.
  return { color: theme.colors.border, opacity: 0.5 };
}

interface SectionArcProps {
  /** The colour that domes upward — i.e. the colour of the band below. */
  color: string;
  /** Override the curve depth. Total height — visible rise is half of it. */
  height?: number;
  /** Thins the fill. Defaults to solid. */
  tintOpacity?: number;
  /** Flip the arc so it dips instead of rises. */
  inverted?: boolean;
  style?: ViewStyle;
}

export function SectionArc({
  color,
  height: ARC_HEIGHT_OVERRIDE,
  tintOpacity = 1,
  inverted = false,
  style,
}: SectionArcProps) {
  const ARC_HEIGHT_USED = ARC_HEIGHT_OVERRIDE ?? ARC_HEIGHT;

  // `preserveAspectRatio="none"` lets the 100-unit viewBox stretch to any screen
  // width while the height stays fixed, so the curve is equally shallow on a
  // small phone and a tablet.
  const curve = inverted
    ? `M0 0 Q50 ${ARC_HEIGHT_USED} 100 0`
    : `M0 ${ARC_HEIGHT_USED} Q50 0 100 ${ARC_HEIGHT_USED}`;
  const fill = inverted
    ? `${curve} L100 0 L0 0 Z`
    : `${curve} L100 ${ARC_HEIGHT_USED} L0 ${ARC_HEIGHT_USED} Z`;

  /*
   * Flat fill, deliberately — no gradient.
   *
   * A vertical fade looked soft at the crest but crisp where the curve meets
   * the screen edges, because that is exactly where the gradient has already
   * reached full strength. The result was a hard little horizontal line at each
   * side and a soft middle: the "straight lines on the arcs". A flat fill makes
   * the boundary the curve itself, uniformly, all the way across. Blending is
   * the job of `tintOpacity`, which is a property of the whole band and so
   * cannot break at the edges.
   */
  return (
    <View style={[styles.arc, style]} pointerEvents="none">
      <Svg
        width="100%"
        height={ARC_HEIGHT_USED}
        viewBox={`0 0 100 ${ARC_HEIGHT_USED}`}
        preserveAspectRatio="none"
      >
        <Path d={fill} fill={color} fillOpacity={tintOpacity} />
      </Svg>
    </View>
  );
}

interface SectionBandProps {
  children: ReactNode;
  /** Band colour — pass a theme token, e.g. `theme.colors.surface`. */
  color: string;
  /** Thins the band fill without touching the content sitting on it. */
  tintOpacity?: number;
  /** Draw the arc joining this band to whatever sits above it. */
  arcTop?: boolean;
  style?: ViewStyle;
}

/** A full-bleed band of colour, optionally curving up into the section above. */
export function SectionBand({
  children,
  color,
  tintOpacity = 1,
  arcTop = true,
  style,
}: SectionBandProps) {
  return (
    <View>
      {arcTop ? <SectionArc color={color} tintOpacity={tintOpacity} /> : null}
      <View style={style}>
        {/* The tint is its own layer so thinning it never drags the cards and
            text sitting on the band down with it. */}
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: tintOpacity }]}
          pointerEvents="none"
        />
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // A hairline overlap kills the sub-pixel seam that can show between the SVG
  // and the solid band beneath it.
  arc: { marginBottom: -1 },
});
