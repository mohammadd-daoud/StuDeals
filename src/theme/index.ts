import { darkColors, lightColors, radius, spacing, typography, type ColorScheme } from './tokens';

export type ColorSchemeName = 'light' | 'dark';

/** The fully-resolved theme object provided to components via context. */
export interface Theme {
  scheme: ColorSchemeName;
  colors: ColorScheme;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
}

export function buildTheme(scheme: ColorSchemeName): Theme {
  return {
    scheme,
    colors: scheme === 'dark' ? darkColors : lightColors,
    spacing,
    radius,
    typography,
  };
}

export const lightTheme = buildTheme('light');
export const darkTheme = buildTheme('dark');

export * from './tokens';
