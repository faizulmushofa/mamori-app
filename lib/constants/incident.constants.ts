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

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

/**
 * Format jam lokal 24-jam deterministik (`HH:mm`, misal `17:12`).
 */
export function formatClockTime(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Format tanggal + jam unggah laporan (`23 Des 2026 · 17:12`).
 */
export function formatDateWithClock(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const day = d.getDate();
  const month = SHORT_MONTHS_ID[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year} · ${formatClockTime(isoString)}`;
}

/**
 * Format waktu unggah untuk kartu Feed: menampilkan jam (`HH:mm`) sekaligus keterangan relatif.
 */
export function formatFeedTimestamp(
  isoString: string,
  nowMs: number = Date.now()
): { shortClock: string; fullLabel: string } {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    return { shortClock: '', fullLabel: '' };
  }

  const clock = formatClockTime(isoString);
  const now = new Date(nowMs);
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const dayMonth = `${d.getDate()} ${SHORT_MONTHS_ID[d.getMonth()]}`;
  const diffMs = Math.max(0, nowMs - d.getTime());
  const minutes = Math.floor(diffMs / 60000);

  let relativePart: string;
  if (minutes < 1) {
    relativePart = 'Baru saja';
  } else if (minutes < 60) {
    relativePart = `${minutes} mnt lalu`;
  } else {
    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
      relativePart = `${hours} jam lalu`;
    } else {
      const days = Math.floor(hours / 24);
      relativePart = days < 7 ? `${days} hari lalu` : '';
    }
  }

  if (isSameDay) {
    return {
      shortClock: clock,
      fullLabel: `Hari ini, ${clock} · ${relativePart}`,
    };
  }

  const datePart =
    d.getFullYear() === now.getFullYear()
      ? dayMonth
      : `${dayMonth} ${d.getFullYear()}`;

  return {
    shortClock: `${dayMonth}, ${clock}`,
    fullLabel: relativePart
      ? `${datePart}, ${clock} · ${relativePart}`
      : `${datePart}, ${clock}`,
  };
}
