export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryHover: string;
  secondary: string;
  verified: string;
  verifiedLight: string;

  danger: string;
  dangerLight: string;
  dangerBorder: string;
  warning: string;
  warningLight: string;
  success: string;
  successLight: string;
  successBorder: string;
  info: string;

  background: string;
  surface: string;
  surfaceSubtle: string;
  surfaceMuted: string;
  floatingSurface: string;
  hairline: string;
  border: string;
  borderDark: string;

  textMain: string;
  textBody: string;
  textMuted: string;
  textLight: string;
  textInverse: string;
  textOnAccent: string;

  overlay: string;
  glassDark: string;
  radiusCircle: string;
  radiusStroke: string;

  mapBoundaryStroke: string;
  mapBoundaryFill: string;
  mapUserDot: string;
  mapUserHalo: string;
}

/**
 * Palet Mode Terang (Light) — Clean Editorial High-Contrast
 */
export const lightColors: ThemeColors = {
  primary: '#0F172A',
  primaryLight: '#F1F5F9',
  primaryHover: '#1E293B',
  secondary: '#475569',
  verified: '#2563EB',
  verifiedLight: '#EFF6FF',

  danger: '#DC2626',
  dangerLight: '#FEF2F2',
  dangerBorder: '#FECACA',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  success: '#059669',
  successLight: '#ECFDF5',
  successBorder: '#A7F3D0',
  info: '#2563EB',

  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceSubtle: '#F8FAFC',
  surfaceMuted: '#F1F5F9',
  floatingSurface: 'rgba(255, 255, 255, 0.95)',
  hairline: '#F1F5F9',
  border: '#E2E8F0',
  borderDark: '#CBD5E1',

  textMain: '#0F172A',
  textBody: '#334155',
  textMuted: '#64748B',
  textLight: '#94A3B8',
  textInverse: '#FFFFFF',
  textOnAccent: '#FFFFFF',

  overlay: 'rgba(15, 23, 42, 0.5)',
  glassDark: 'rgba(15, 23, 42, 0.78)',
  radiusCircle: 'rgba(220, 38, 38, 0.14)',
  radiusStroke: 'rgba(220, 38, 38, 0.82)',

  // Garis poligon denah kampus biru elektrik kontras tinggi agar terlihat jelas di peta terang/OSM
  mapBoundaryStroke: '#2563EB',
  mapBoundaryFill: 'rgba(37, 99, 235, 0.12)',
  mapUserDot: '#2563EB',
  mapUserHalo: 'rgba(37, 99, 235, 0.22)',
};

/**
 * Palet Mode Gelap (Dark) — High-Contrast Night Slate
 */
export const darkColors: ThemeColors = {
  primary: '#F8FAFC',
  primaryLight: '#1E293B',
  primaryHover: '#E2E8F0',
  secondary: '#94A3B8',
  verified: '#60A5FA',
  verifiedLight: 'rgba(59, 130, 246, 0.2)',

  danger: '#F87171',
  dangerLight: 'rgba(239, 68, 68, 0.16)',
  dangerBorder: 'rgba(248, 113, 113, 0.45)',
  warning: '#FBBF24',
  warningLight: 'rgba(245, 158, 11, 0.16)',
  success: '#34D399',
  successLight: 'rgba(16, 185, 129, 0.16)',
  successBorder: 'rgba(52, 211, 153, 0.42)',
  info: '#60A5FA',

  background: '#090D16',
  surface: '#111827',
  surfaceSubtle: '#161F30',
  surfaceMuted: '#1E293B',
  floatingSurface: 'rgba(17, 24, 39, 0.94)',
  hairline: '#1E293B',
  border: '#273244',
  borderDark: '#37455B',

  textMain: '#F8FAFC',
  textBody: '#CBD5E1',
  textMuted: '#94A3B8',
  textLight: '#64748B',
  textInverse: '#090D16',
  textOnAccent: '#FFFFFF',

  overlay: 'rgba(2, 6, 23, 0.72)',
  glassDark: 'rgba(9, 13, 22, 0.82)',
  radiusCircle: 'rgba(248, 113, 113, 0.18)',
  radiusStroke: 'rgba(248, 113, 113, 0.9)',

  // Garis poligon denah kampus sky cyan menyala agar kontras tajam di peta gelap maupun satelit
  mapBoundaryStroke: '#38BDF8',
  mapBoundaryFill: 'rgba(56, 189, 248, 0.16)',
  mapUserDot: '#38BDF8',
  mapUserHalo: 'rgba(56, 189, 248, 0.26)',
};

/** Alias default (light) untuk kompatibilitas modul non-hook */
export const colors: ThemeColors = lightColors;

export function getThemeColors(mode: ResolvedTheme): ThemeColors {
  return mode === 'dark' ? darkColors : lightColors;
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  xs: 4,
  sm: 8,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  full: 9999,
} as const;

export const typography = {
  fontFamily: {
    mono:
      typeof process !== 'undefined' && process.env?.EXPO_OS === 'ios'
        ? 'Menlo'
        : 'monospace',
  },
  size: {
    xs: 11,
    sm: 13,
    base: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    title: 28,
  },
  weight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
} as const;

export const shadows = {
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 8,
  },
} as const;
