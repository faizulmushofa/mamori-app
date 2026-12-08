import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useMamoriStore } from '../stores/useMamoriStore';
import {
  getThemeColors,
  type ResolvedTheme,
  type ThemeColors,
  type ThemePreference,
} from '../styles/theme';

export function useTheme() {
  const systemScheme = useColorScheme();
  const themePreference = useMamoriStore((s) => s.themePreference);
  const setThemePreference = useMamoriStore((s) => s.setThemePreference);

  const colorScheme: ResolvedTheme =
    themePreference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themePreference;

  const isDark = colorScheme === 'dark';
  const colors = useMemo(() => getThemeColors(colorScheme), [colorScheme]);

  return {
    isDark,
    colorScheme,
    themePreference: themePreference as ThemePreference,
    setThemePreference,
    colors,
  };
}

export function useThemedStyles<T>(factory: (colors: ThemeColors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [colors, factory]);
}
