import type { Coordinates } from '../lib/types/geo.types';

export type IncidentCategory =
  | 'fasilitas'
  | 'kebersihan'
  | 'drainase'
  | 'pohon'
  | 'listrik'
  | 'bencana'
  | 'lainnya';

export type IncidentSeverity = 'rendah' | 'sedang' | 'tinggi';

export type IncidentStatus =
  | 'dilaporkan'
  | 'terverifikasi'
  | 'diteruskan'
  | 'dikerjakan'
  | 'selesai'
  | 'ditolak';

export interface IncidentItem {
  id: string;
  title: string;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  coordinates: Coordinates;
  campusId?: 'umm-3' | 'umm-2' | 'umm-1';
  locationLabel?: string;
  photoUrl?: string;
  afterPhotoUrl?: string;
  reporterName: string;
  reporterRole?: string;
  reporterAvatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  evacuationBarrier: boolean; // Menghalangi jalur evakuasi (F-05)
  confirmationsCount: number; // Jumlah konfirmasi "Masih ada di sini" (F-20)
  commentsCount?: number;
  unresponsiveDays?: number;  // Hari tanpa respons (F-33)
  verifiedBy?: 'komunitas' | 'resmi';
}

export interface StatusTimelineEvent {
  status: IncidentStatus;
  label: string;
  actor: string;
  timestamp: string;
  notes?: string;
  isDone: boolean;
  isCurrent: boolean;
}

export const CATEGORY_METADATA: Record<
  IncidentCategory,
  { label: string; icon: string; color: string; bgColor: string }
> = {
  fasilitas: {
    label: 'Fasilitas',
    icon: 'construct-outline',
    color: '#0F172A',
    bgColor: '#F1F5F9',
  },
  kebersihan: {
    label: 'Kebersihan',
    icon: 'trash-outline',
    color: '#0F172A',
    bgColor: '#F1F5F9',
  },
  drainase: {
    label: 'Drainase',
    icon: 'water-outline',
    color: '#0284C7',
    bgColor: '#F0F9FF',
  },
  pohon: {
    label: 'Pohon & Area',
    icon: 'leaf-outline',
    color: '#15803D',
    bgColor: '#F0FDF4',
  },
  listrik: {
    label: 'Kelistrikan',
    icon: 'flash-outline',
    color: '#B45309',
    bgColor: '#FFFBEB',
  },
  bencana: {
    label: 'Risiko K3',
    icon: 'warning-outline',
    color: '#DC2626',
    bgColor: '#FEF2F2',
  },
  lainnya: {
    label: 'Lainnya',
    icon: 'information-circle-outline',
    color: '#475569',
    bgColor: '#F1F5F9',
  },
};

export const SEVERITY_METADATA: Record<
  IncidentSeverity,
  { label: string; color: string; bgColor: string }
> = {
  rendah: { label: 'Rendah', color: '#475569', bgColor: '#F1F5F9' },
  sedang: { label: 'Sedang', color: '#B45309', bgColor: '#FFFBEB' },
  tinggi: { label: 'Darurat', color: '#DC2626', bgColor: '#FEF2F2' },
};

export const STATUS_METADATA: Record<
  IncidentStatus,
  { label: string; color: string; bgColor: string; stepOrder: number }
> = {
  dilaporkan: { label: 'Menunggu', color: '#475569', bgColor: '#F1F5F9', stepOrder: 1 },
  terverifikasi: { label: 'Terverifikasi', color: '#2563EB', bgColor: '#EFF6FF', stepOrder: 2 },
  diteruskan: { label: 'Diteruskan', color: '#0F172A', bgColor: '#F1F5F9', stepOrder: 3 },
  dikerjakan: { label: 'Dikerjakan', color: '#B45309', bgColor: '#FFFBEB', stepOrder: 4 },
  selesai: { label: 'Selesai', color: '#059669', bgColor: '#ECFDF5', stepOrder: 5 },
  ditolak: { label: 'Ditolak', color: '#DC2626', bgColor: '#FEF2F2', stepOrder: 0 },
};
