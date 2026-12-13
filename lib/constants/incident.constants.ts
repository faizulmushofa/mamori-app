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
    color: '#27272A',
    bgColor: '#F4F4F5',
    darkColor: '#E4E4E7',
    darkBgColor: '#1F1F23',
  },
  kebersihan: {
    label: 'Kebersihan',
    icon: 'sparkles-outline',
    color: '#27272A',
    bgColor: '#F4F4F5',
    darkColor: '#E4E4E7',
    darkBgColor: '#1F1F23',
  },
  drainase: {
    label: 'Drainase',
    icon: 'water-outline',
    color: '#0284C7',
    bgColor: '#F0F9FF',
    darkColor: '#38BDF8',
    darkBgColor: 'rgba(56, 189, 248, 0.14)',
  },
  pohon: {
    label: 'Area Luar',
    icon: 'leaf-outline',
    color: '#15803D',
    bgColor: '#F0FDF4',
    darkColor: '#4ADE80',
    darkBgColor: 'rgba(74, 222, 128, 0.14)',
  },
  listrik: {
    label: 'Listrik',
    icon: 'flash-outline',
    color: '#B45309',
    bgColor: '#FFFBEB',
    darkColor: '#FBBF24',
    darkBgColor: 'rgba(251, 191, 36, 0.14)',
  },
  bencana: {
    label: 'Keamanan K3',
    icon: 'alert-circle-outline',
    color: '#E11D48',
    bgColor: '#FFF1F2',
    darkColor: '#FB7185',
    darkBgColor: 'rgba(251, 113, 133, 0.15)',
  },
  lainnya: {
    label: 'Lainnya',
    icon: 'ellipsis-horizontal',
    color: '#52525B',
    bgColor: '#F4F4F5',
    darkColor: '#A1A1AA',
    darkBgColor: '#1F1F23',
  },
};

export const SEVERITY_METADATA: Record<IncidentSeverity, ThemedBadgeMeta> = {
  rendah: {
    label: 'Rendah',
    color: '#52525B',
    bgColor: '#F4F4F5',
    darkColor: '#A1A1AA',
    darkBgColor: '#1F1F23',
  },
  sedang: {
    label: 'Sedang',
    color: '#B45309',
    bgColor: '#FFFBEB',
    darkColor: '#FBBF24',
    darkBgColor: 'rgba(251, 191, 36, 0.14)',
  },
  tinggi: {
    label: 'Darurat',
    color: '#E11D48',
    bgColor: '#FFF1F2',
    darkColor: '#FB7185',
    darkBgColor: 'rgba(251, 113, 133, 0.15)',
  },
};

export const STATUS_METADATA: Record<
  IncidentStatus,
  ThemedBadgeMeta & { stepOrder: number }
> = {
  dilaporkan: {
    label: 'Dilaporkan',
    color: '#71717A',
    bgColor: '#F4F4F5',
    darkColor: '#A1A1AA',
    darkBgColor: '#1F1F23',
    stepOrder: 1,
  },
  terverifikasi: {
    label: 'Terverifikasi',
    color: '#0095F6',
    bgColor: '#F0F9FF',
    darkColor: '#38BDF8',
    darkBgColor: 'rgba(56, 189, 248, 0.15)',
    stepOrder: 2,
  },
  diteruskan: {
    label: 'Diteruskan',
    color: '#52525B',
    bgColor: '#F4F4F5',
    darkColor: '#D4D4D8',
    darkBgColor: '#27272A',
    stepOrder: 3,
  },
  dikerjakan: {
    label: 'Diproses',
    color: '#D97706',
    bgColor: '#FFFBEB',
    darkColor: '#FBBF24',
    darkBgColor: 'rgba(251, 191, 36, 0.15)',
    stepOrder: 4,
  },
  selesai: {
    label: 'Selesai',
    color: '#16A34A',
    bgColor: '#F0FDF4',
    darkColor: '#4ADE80',
    darkBgColor: 'rgba(74, 222, 128, 0.15)',
    stepOrder: 5,
  },
  ditolak: {
    label: 'Ditutup',
    color: '#E11D48',
    bgColor: '#FFF1F2',
    darkColor: '#FB7185',
    darkBgColor: 'rgba(251, 113, 133, 0.15)',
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
