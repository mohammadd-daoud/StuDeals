import { useMemo } from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/providers/ThemeProvider';
import type { ColorScheme } from '@/theme';

export type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'subtitle'
  | 'body'
  | 'caption'
  | 'label';

export type ColorToken = Exclude<
  keyof ColorScheme,
  'brandGradient' | 'heroGradient' | 'accentGradient'
>;

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: ColorToken;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  align?: TextStyle['textAlign'];
  muted?: boolean;
}

const VARIANT_STYLE: Record<
  TextVariant,
  { size: number; lineHeight: number; weight: TextStyle['fontWeight'] }
> = {
  display: { size: 36, lineHeight: 44, weight: '700' },
  title: { size: 28, lineHeight: 36, weight: '700' },
  heading: { size: 22, lineHeight: 30, weight: '600' },
  subtitle: { size: 18, lineHeight: 26, weight: '600' },
  body: { size: 15, lineHeight: 22, weight: '400' },
  caption: { size: 13, lineHeight: 18, weight: '400' },
  label: { size: 11, lineHeight: 14, weight: '500' },
};

const WEIGHT_MAP: Record<NonNullable<TextProps['weight']>, TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

export function Text({
  variant = 'body',
  color,
  weight,
  align,
  muted = false,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme();

  const computed = useMemo<TextStyle>(() => {
    const base = VARIANT_STYLE[variant];
    const resolvedColor: ColorToken = color ?? (muted ? 'textMuted' : 'text');
    return {
      fontSize: base.size,
      lineHeight: base.lineHeight,
      fontWeight: weight ? WEIGHT_MAP[weight] : base.weight,
      color: theme.colors[resolvedColor],
      ...(align ? { textAlign: align } : null),
    };
  }, [variant, color, muted, weight, align, theme]);

  return <RNText {...rest} style={[computed, style]} />;
}
