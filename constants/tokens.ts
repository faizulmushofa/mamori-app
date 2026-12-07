import { Platform } from 'react-native';

/**
 * MAMORI Design System Tokens (Clean Monochrome Editorial — Instagram x Quora)
 * Mengutamakan permukaan putih bersih (#FFFFFF), tipografi tajam (#0F172A),
 * garis pemisah tipis (#F1F5F9), dan sinyal warna terukur hanya untuk verifikasi & darurat.
 */

export const colors = {
  // Primary Ink & Verified Accent
  primary: '#0F172A',        // Ink Black — aksi utama, tab aktif, tombol utama
  primaryLight: '#F1F5F9',   // Tint monokrom lembut
  primaryHover: '#1E293B',   // Slate 800
  secondary: '#475569',      // Slate 600
  verified: '#2563EB',       // Verified Blue — khusus centang resmi & GPS aktif
  verifiedLight: '#EFF6FF',  // Tint biru lembut untuk badge Terverifikasi

  // Semantic Status & Emergency Colors
  danger: '#DC2626',         // Evacuation / Darurat
  dangerLight: '#FEF2F2',
  warning: '#D97706',        // Sedang dikerjakan / Perhatian
  warningLight: '#FFFBEB',
  success: '#059669',        // Selesai / Aman
  successLight: '#ECFDF5',
  info: '#2563EB',

  // Category Accents (Restrained & Clean)
  categoryFasilitas: '#0F172A',
  categoryKebersihan: '#059669',
  categoryDrainase: '#0284C7',
  categoryPohon: '#16A34A',
  categoryListrik: '#D97706',
  categoryBencana: '#DC2626',
  categoryLainnya: '#475569',

  // Pure Surfaces & Hairline Dividers
  background: '#FFFFFF',     // Kanvas utama putih bersih ala Instagram/Quora
  surface: '#FFFFFF',        // Permukaan kartu/sheet putih murni
  surfaceSubtle: '#F8FAFC',  // Latar sekunder sangat lembut
  surfaceMuted: '#F1F5F9',   // Pil monokrom netral
  hairline: '#F1F5F9',       // Garis pemisah antar postingan 1px
  border: '#E2E8F0',         // Garis tepi tombol sekunder & input
  borderDark: '#CBD5E1',     // Garis tepi kapsul upvote & kontrol

  // Typography Colors
  textMain: '#0F172A',       // Judul & nama pelapor (kontras tajam)
  textBody: '#334155',       // Narasi deskripsi postingan ala Quora
  textMuted: '#64748B',      // Waktu, jarak, subteks lokasi
  textLight: '#94A3B8',      // Placeholder & ikon non-aktif
  textInverse: '#FFFFFF',

  // Overlays & Spatial Map Highlights
  overlay: 'rgba(15, 23, 42, 0.5)',
  glassDark: 'rgba(15, 23, 42, 0.74)',
  radius25mCircle: 'rgba(220, 38, 38, 0.14)',
  radius25mStroke: 'rgba(220, 38, 38, 0.78)',
} as const;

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
    mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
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
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 8,
  },
} as const;
