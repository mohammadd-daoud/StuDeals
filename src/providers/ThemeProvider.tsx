import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useThemeStore } from '@/store/themeStore';
import { buildTheme, type ColorSchemeName, type Theme } from '@/theme';

interface ThemeContextValue {
  theme: Theme;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const mode = useThemeStore((state) => state.mode);

  const theme = useMemo<Theme>(() => {
    const scheme: ColorSchemeName =
      mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
    return buildTheme(scheme);
  }, [mode, systemScheme]);

  const value = useMemo<ThemeContextValue>(() => ({ theme }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Access the resolved theme. Throws if used outside `ThemeProvider`. */
export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx.theme;
}

/**
 * Build memoised, theme-aware styles. The factory is re-run only when the
 * theme reference changes (i.e. on light/dark switch).
 */
export function useThemedStyles<T>(factory: (theme: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}
