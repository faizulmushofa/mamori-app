import type {
  IncidentCategory,
  IncidentSeverity,
} from '../types/incident.types.ts';
import type { FlashMode } from 'expo-camera';

/** Topik laporan yang dapat dipilih pada komposer (tanpa `lainnya`). */
export const REPORT_CATEGORIES: IncidentCategory[] = [
  'bencana',
  'listrik',
  'drainase',
  'pohon',
  'fasilitas',
  'kebersihan',
];

export const REPORT_SEVERITIES: IncidentSeverity[] = [
  'rendah',
  'sedang',
  'tinggi',
];

export const CAMERA_ZOOM_PRESETS = [
  { label: '1x', value: 0 },
  { label: '1.5x', value: 0.25 },
  { label: '2x', value: 0.55 },
] as const;

/** Urutan siklus tombol flash: off → auto → on → off. */
export const FLASH_MODE_CYCLE: Partial<Record<FlashMode, FlashMode>> = {
  off: 'auto',
  auto: 'on',
  on: 'off',
};

export const FLASH_MODE_ICON: Record<string, string> = {
  off: 'flash-off-outline',
  auto: 'flash-outline',
  on: 'flash',
};

export const FLASH_MODE_LABEL: Record<string, string> = {
  off: 'Off',
  auto: 'Auto',
  on: 'Flash',
};

export const CAMPUS_DETECTED_COLOR = '#22C55E';
export const CAMPUS_UNKNOWN_COLOR = '#F59E0B';

/** Label tombol simulasi lokasi kampus (uji coba di luar area UMM). */
export const CAMPUS_SIMULATION_LABEL = 'Tes di GKB 3';
export const CAMPUS_SIMULATION_ACTIVE_LABEL = 'GPS Asli';

export const REPORT_DEFAULT_TITLE = 'Laporan lapangan sivitas UMM';
export const REPORT_FALLBACK_AUTHOR = 'Sivitas UMM';
export const REPORT_TITLE_MAX_LENGTH = 90;
export const REPORT_PHOTO_BYTES_ESTIMATE = 1024 * 512;
