import type { ViewStyle } from 'react-native';

/**
 * STUDEALS design tokens — "Midnight Campus".
 *
 * The palette is sampled directly from the app icon: a charcoal plate (#2A303A)
 * carrying a vivid blue mark (#1481E1) and a gold sparkle (#D3AA6C). Charcoal is
 * the signature *surface* (hero cards, code cards, dark mode), blue is the
 * action colour, gold is the "deal" highlight. No other hues — the restraint is
 * the identity.
 */
const palette = {
  // Ink — the charcoal plate the logo sits on
  ink900: '#1A1E26',
  ink850: '#1E232C',
  ink800: '#21262F',
  ink750: '#252B35',
  ink700: '#2A303A', // ← the exact brand plate colour
  ink600: '#363D4A',
  ink500: '#464F5F',

  // Blue — the logo mark
  blue50: '#EBF4FE',
  blue100: '#D6E9FC',
  blue200: '#A9D0F8',
  blue300: '#6FB2F3',
  blue400: '#3C96EA',
  blue500: '#1481E1', // ← the exact mark blue
  blue600: '#0E6DC4',
  blue700: '#0B579C',

  // Gold — the sparkle
  gold50: '#FBF6EC',
  gold100: '#F5EAD6',
  gold300: '#E3C489',
  gold400: '#D3AA6C', // ← the exact sparkle gold
  gold500: '#BE9150',
  gold600: '#A97C2F', // readable as text on light surfaces

  white: '#FFFFFF',
  black: '#000000',

  // Cool neutrals, tinted toward the ink
  gray500: '#667085',
  gray400: '#8D96A5',
  gray300: '#B9C0CB',
  gray200: '#D9DDE4',
  gray150: '#E5E8ED',
  gray100: '#EFF1F4',
  gray50: '#F7F8FA',
  snow: '#F9FAFC',

  // Semantic states are drawn from the brand palette, not a separate rainbow:
  // gold carries "positive / verified", slate carries "pending". The single
  // exception is a restrained brick red for destructive actions and errors —
  // dropping that signal entirely would cost real usability.
  brick500: '#B4505C',
  brick100: '#F7E4E7',
  brick300: '#E0868F',
} as const;

export interface ColorScheme {
  primary: string;
  primaryMuted: string;
  primaryDeep: string;
  onPrimary: string;
  /** Gold — the "deal" accent. */
  accent: string;
  accentMuted: string;
  gold: string;
  goldMuted: string;
  /** The exact brand plate charcoal, for surfaces that echo the app icon. */
  plate: string;
  onPlate: string;
  brandGradient: readonly [string, string];
  /** Charcoal hero gradient — mirrors the icon plate. */
  heroGradient: readonly [string, string, string];
  /** Gold gradient for deal CTAs, stripes, and highlights. */
  accentGradient: readonly [string, string];
  tintBlue: string;
  tintGold: string;
  tintSlate: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderLight: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  success: string;
  successSurface: string;
  warning: string;
  warningSurface: string;
  danger: string;
  dangerSurface: string;
  overlay: string;
  skeleton: string;
}

export const lightColors: ColorScheme = {
  primary: palette.blue600,
  primaryMuted: palette.blue100,
  primaryDeep: palette.blue700,
  onPrimary: palette.white,
  accent: palette.gold600,
  accentMuted: palette.gold100,
  gold: palette.gold600,
  goldMuted: palette.gold100,
  plate: palette.ink700,
  onPlate: palette.white,
  brandGradient: [palette.blue400, palette.blue700],
  heroGradient: ['#3A4250', '#2A303A', '#1C212A'],
  accentGradient: [palette.gold300, palette.gold500],
  tintBlue: palette.blue50,
  tintGold: palette.gold50,
  tintSlate: palette.gray100,
  background: palette.snow,
  surface: palette.white,
  surfaceElevated: palette.white,
  border: palette.gray150,
  borderLight: palette.gray100,
  text: palette.ink900,
  textSecondary: palette.ink500,
  textMuted: palette.gray500,
  textInverse: palette.white,
  success: palette.gold600,
  successSurface: palette.gold100,
  warning: palette.gray500,
  warningSurface: palette.gray100,
  danger: palette.brick500,
  dangerSurface: palette.brick100,
  overlay: 'rgba(26, 30, 38, 0.6)',
  skeleton: palette.gray100,
};

export const darkColors: ColorScheme = {
  primary: palette.blue400,
  primaryMuted: 'rgba(60, 150, 234, 0.16)',
  primaryDeep: palette.blue300,
  onPrimary: palette.ink900,
  accent: palette.gold400,
  accentMuted: 'rgba(211, 170, 108, 0.16)',
  gold: palette.gold400,
  goldMuted: 'rgba(211, 170, 108, 0.16)',
  plate: palette.ink700,
  onPlate: palette.white,
  brandGradient: [palette.blue400, palette.blue700],
  heroGradient: ['#3A4250', '#2A303A', '#1C212A'],
  accentGradient: [palette.gold300, palette.gold500],
  tintBlue: 'rgba(60, 150, 234, 0.14)',
  tintGold: 'rgba(211, 170, 108, 0.14)',
  tintSlate: 'rgba(137, 150, 170, 0.14)',
  background: palette.ink900,
  surface: palette.ink800,
  surfaceElevated: palette.ink750,
  border: palette.ink600,
  borderLight: palette.ink600,
  text: palette.gray50,
  textSecondary: palette.gray300,
  textMuted: palette.gray400,
  textInverse: palette.ink900,
  success: palette.gold400,
  successSurface: 'rgba(211, 170, 108, 0.16)',
  warning: palette.gray400,
  warningSurface: 'rgba(137, 150, 170, 0.14)',
  danger: palette.brick300,
  dangerSurface: 'rgba(224, 134, 143, 0.16)',
  overlay: 'rgba(0, 0, 0, 0.68)',
  skeleton: palette.ink750,
};

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  '2xl': 32,
  full: 999,
} as const;

export const typography = {
  family: {
    regular: undefined as string | undefined,
  },
  size: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    display: 36,
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeight: {
    xs: 14,
    sm: 18,
    md: 22,
    lg: 24,
    xl: 28,
    '2xl': 32,
    '3xl': 38,
    display: 44,
  },
} as const;

export const shadows: Record<'sm' | 'md' | 'lg' | 'accentGlow' | 'plate', ViewStyle> = {
  sm: {
    shadowColor: '#1A1E26',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  md: {
    shadowColor: '#1A1E26',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  /** Blue glow for primary actions. */
  lg: {
    shadowColor: '#1481E1',
    shadowOpacity: 0.3,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  /** Gold glow for deal CTAs. */
  accentGlow: {
    shadowColor: '#BE9150',
    shadowOpacity: 0.34,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  /** Deep shadow for charcoal hero surfaces. */
  plate: {
    shadowColor: '#1A1E26',
    shadowOpacity: 0.22,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
};

export type SpacingToken = keyof typeof spacing;
export type RadiusToken = keyof typeof radius;
export type FontSizeToken = keyof typeof typography.size;
export type FontWeightToken = keyof typeof typography.weight;
