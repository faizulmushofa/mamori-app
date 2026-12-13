import type { Coordinates } from './geo.types.ts';

export type CampusId = 'umm-3' | 'umm-2' | 'umm-1';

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
  campusId?: CampusId;
  title: string;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  coordinates: Coordinates;
  locationLabel?: string;
  photoUrl?: string;
  afterPhotoUrl?: string;
  reporterId?: string;
  reporterName: string;
  reporterRole?: string;
  reporterAvatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  evacuationBarrier: boolean;
  confirmationsCount: number;
  commentsCount?: number;
  unresponsiveDays?: number;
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

export type DbIncidentCategory =
  | 'facility'
  | 'cleanliness'
  | 'drainage'
  | 'tree'
  | 'electrical'
  | 'disaster_risk'
  | 'other';

export type DbIncidentSeverity = 'low' | 'medium' | 'high';

export type DbIncidentStatus =
  | 'reported'
  | 'verified'
  | 'forwarded'
  | 'in_progress'
  | 'resolved'
  | 'rejected'
  | 'reopened';

export interface DbIncidentFeedRow {
  id: string;
  title: string | null;
  description: string | null;
  category: DbIncidentCategory;
  severity: DbIncidentSeverity;
  status: DbIncidentStatus;
  blocks_evacuation: boolean;
  location_label: string | null;
  latitude: number;
  longitude: number;
  reporter_id?: string | null;
  reporter_name: string | null;
  reporter_avatar_url: string | null;
  verification_source: string | null;
  photo_storage_path: string | null;
  confirmations_count: number | null;
  comments_count: number | null;
  created_at: string;
  updated_at: string;
}

export type DataSourceMode = 'remote' | 'offline-cache';
