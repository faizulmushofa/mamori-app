import type {
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
} from '../types/incident.types.ts';

export interface ThemedBadgeMeta {
  label: string;
  color: string;
  bgColor: string;
  darkColor: string;
  darkBgColor: string;
}

export const CATEGORY_METADATA: Record<
  IncidentCategory,
  ThemedBadgeMeta & { icon: string }
> = {
  fasilitas: {
    label: 'Fasilitas',
    icon: 'construct-outline',
    color: '#0F172A',
    bgColor: '#F1F5F9',
    darkColor: '#E2E8F0',
    darkBgColor: '#1E293B',
  },
  kebersihan: {
    label: 'Kebersihan',
    icon: 'trash-outline',
    color: '#0F172A',
    bgColor: '#F1F5F9',
    darkColor: '#E2E8F0',
    darkBgColor: '#1E293B',
  },
  drainase: {
    label: 'Drainase',
    icon: 'water-outline',
    color: '#0284C7',
    bgColor: '#F0F9FF',
    darkColor: '#38BDF8',
    darkBgColor: 'rgba(14, 165, 233, 0.18)',
  },
  pohon: {
    label: 'Pohon & Area',
    icon: 'leaf-outline',
    color: '#15803D',
    bgColor: '#F0FDF4',
    darkColor: '#4ADE80',
    darkBgColor: 'rgba(34, 197, 94, 0.16)',
  },
  listrik: {
    label: 'Kelistrikan',
    icon: 'flash-outline',
    color: '#B45309',
    bgColor: '#FFFBEB',
    darkColor: '#FBBF24',
    darkBgColor: 'rgba(245, 158, 11, 0.18)',
  },
  bencana: {
    label: 'Risiko K3',
    icon: 'warning-outline',
    color: '#DC2626',
    bgColor: '#FEF2F2',
    darkColor: '#F87171',
    darkBgColor: 'rgba(239, 68, 68, 0.18)',
  },
  lainnya: {
    label: 'Lainnya',
    icon: 'information-circle-outline',
    color: '#475569',
    bgColor: '#F1F5F9',
    darkColor: '#CBD5E1',
    darkBgColor: '#1E293B',
  },
};

export const SEVERITY_METADATA: Record<IncidentSeverity, ThemedBadgeMeta> = {
  rendah: {
    label: 'Rendah',
    color: '#475569',
    bgColor: '#F1F5F9',
    darkColor: '#CBD5E1',
    darkBgColor: '#1E293B',
  },
  sedang: {
    label: 'Sedang',
    color: '#B45309',
    bgColor: '#FFFBEB',
    darkColor: '#FBBF24',
    darkBgColor: 'rgba(245, 158, 11, 0.18)',
  },
  tinggi: {
    label: 'Darurat',
    color: '#DC2626',
    bgColor: '#FEF2F2',
    darkColor: '#F87171',
    darkBgColor: 'rgba(239, 68, 68, 0.18)',
  },
};

export const STATUS_METADATA: Record<
  IncidentStatus,
  ThemedBadgeMeta & { stepOrder: number }
> = {
  dilaporkan: {
    label: 'Menunggu',
    color: '#475569',
    bgColor: '#F1F5F9',
    darkColor: '#CBD5E1',
    darkBgColor: '#1E293B',
    stepOrder: 1,
  },
  terverifikasi: {
    label: 'Terverifikasi',
    color: '#2563EB',
    bgColor: '#EFF6FF',
    darkColor: '#60A5FA',
    darkBgColor: 'rgba(59, 130, 246, 0.2)',
    stepOrder: 2,
  },
  diteruskan: {
    label: 'Diteruskan',
    color: '#0F172A',
    bgColor: '#F1F5F9',
    darkColor: '#E2E8F0',
    darkBgColor: '#1E293B',
    stepOrder: 3,
  },
  dikerjakan: {
    label: 'Dikerjakan',
    color: '#B45309',
    bgColor: '#FFFBEB',
    darkColor: '#FBBF24',
    darkBgColor: 'rgba(245, 158, 11, 0.18)',
    stepOrder: 4,
  },
  selesai: {
    label: 'Selesai',
    color: '#059669',
    bgColor: '#ECFDF5',
    darkColor: '#34D399',
    darkBgColor: 'rgba(16, 185, 129, 0.18)',
    stepOrder: 5,
  },
  ditolak: {
    label: 'Ditolak',
    color: '#DC2626',
    bgColor: '#FEF2F2',
    darkColor: '#F87171',
    darkBgColor: 'rgba(239, 68, 68, 0.18)',
    stepOrder: 0,
  },
};

export function resolveBadgePalette<T extends ThemedBadgeMeta>(
  meta: T,
  isDark: boolean
): { color: string; bgColor: string } {
  return {
    color: isDark ? meta.darkColor : meta.color,
    bgColor: isDark ? meta.darkBgColor : meta.bgColor,
  };
}
