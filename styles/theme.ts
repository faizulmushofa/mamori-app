export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryHover: string;
  accent: string;
  accentLight: string;
  accentBorder: string;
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
 * Light Mode — Native Minimalist Neutral (Instagram / Threads / Linear Mobile)
 * Putih bersih tajam, surface sekunder soft-fill tanpa border kasar, 95% monokrom.
 */
export const lightColors: ThemeColors = {
  primary: '#0A0A0A',
  primaryLight: '#F4F4F5',
  primaryHover: '#27272A',
  accent: '#0A0A0A',
  accentLight: '#F4F4F5',
  accentBorder: '#E4E4E7',
  secondary: '#52525B',
  verified: '#0095F6',
  verifiedLight: '#F0F9FF',

  danger: '#E11D48',
  dangerLight: '#FFF1F2',
  dangerBorder: '#FFE4E6',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  success: '#16A34A',
  successLight: '#F0FDF4',
  successBorder: '#DCFCE7',
  info: '#0095F6',

  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceSubtle: '#F4F4F5',
  surfaceMuted: '#EFEFF1',
  floatingSurface: 'rgba(255, 255, 255, 0.96)',
  hairline: '#EFEFEF',
  border: '#E4E4E7',
  borderDark: '#D4D4D8',

  textMain: '#0A0A0A',
  textBody: '#27272A',
  textMuted: '#71717A',
  textLight: '#A1A1AA',
  textInverse: '#FFFFFF',
  textOnAccent: '#FFFFFF',

  overlay: 'rgba(0, 0, 0, 0.45)',
  glassDark: 'rgba(10, 10, 10, 0.72)',
  radiusCircle: 'rgba(225, 29, 72, 0.12)',
  radiusStroke: 'rgba(225, 29, 72, 0.80)',

  mapBoundaryStroke: '#2563EB',
  mapBoundaryFill: 'rgba(37, 99, 235, 0.10)',
  mapUserDot: '#0095F6',
  mapUserHalo: 'rgba(0, 149, 246, 0.22)',
};

/**
 * Dark Mode — True Native OLED / Neutral Dark (#0A0A0A / #141416)
 * Netral murni tanpa tint biru SaaS maupun coklat kusam.
 */
export const darkColors: ThemeColors = {
  primary: '#FAFAFA',
  primaryLight: '#1C1C1F',
  primaryHover: '#E4E4E7',
  accent: '#FAFAFA',
  accentLight: '#1C1C1F',
  accentBorder: '#27272A',
  secondary: '#A1A1AA',
  verified: '#38BDF8',
  verifiedLight: 'rgba(56, 189, 248, 0.14)',

  danger: '#FB7185',
  dangerLight: 'rgba(251, 113, 133, 0.14)',
  dangerBorder: 'rgba(251, 113, 133, 0.30)',
  warning: '#FBBF24',
  warningLight: 'rgba(251, 191, 36, 0.14)',
  success: '#4ADE80',
  successLight: 'rgba(74, 222, 128, 0.14)',
  successBorder: 'rgba(74, 222, 128, 0.28)',
  info: '#38BDF8',

  background: '#0A0A0A',
  surface: '#121214',
  surfaceSubtle: '#1A1A1D',
  surfaceMuted: '#222226',
  floatingSurface: 'rgba(18, 18, 20, 0.96)',
  hairline: '#1F1F22',
  border: '#27272A',
  borderDark: '#3F3F46',

  textMain: '#FAFAFA',
  textBody: '#D4D4D8',
  textMuted: '#8E8E93',
  textLight: '#636366',
  textInverse: '#0A0A0A',
  textOnAccent: '#FFFFFF',

  overlay: 'rgba(0, 0, 0, 0.72)',
  glassDark: 'rgba(10, 10, 10, 0.80)',
  radiusCircle: 'rgba(251, 113, 133, 0.16)',
  radiusStroke: 'rgba(251, 113, 133, 0.85)',

  mapBoundaryStroke: '#38BDF8',
  mapBoundaryFill: 'rgba(56, 189, 248, 0.14)',
  mapUserDot: '#38BDF8',
  mapUserHalo: 'rgba(56, 189, 248, 0.24)',
};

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
  xs: 6,
  sm: 8,
  md: 12,
  lg: 14,
  xl: 18,
  xxl: 24,
  full: 9999,
} as const;

const monoFont =
  typeof process !== 'undefined' && process.env?.EXPO_OS === 'ios'
    ? 'Menlo'
    : 'monospace';

/**
 * Optical font tokens (Manrope) — tanpa mencampur `fontWeight` agar Android & iOS
 * merender kurva asli tiap bobot secara mulus tanpa synthetic faux-bold.
 */
export const font = {
  regular: { fontFamily: 'Manrope_400Regular' },
  medium: { fontFamily: 'Manrope_500Medium' },
  semibold: { fontFamily: 'Manrope_600SemiBold' },
  bold: { fontFamily: 'Manrope_700Bold' },
  extrabold: { fontFamily: 'Manrope_800ExtraBold' },
} as const;

export const typography = {
  fontFamily: {
    regular: 'Manrope_400Regular',
    medium: 'Manrope_500Medium',
    semibold: 'Manrope_600SemiBold',
    bold: 'Manrope_700Bold',
    extrabold: 'Manrope_800ExtraBold',
    mono: monoFont,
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
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.09,
    shadowRadius: 12,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 6,
  },
} as const;
