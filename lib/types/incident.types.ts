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

export type IncidentPhotoType = 'evidence' | 'resolution';
export type IncidentVoteType = 'still_there' | 'resolved';

export interface IncidentPhotoItem {
  id: string;
  url: string;
  photoType: IncidentPhotoType;
  caption?: string;
  uploadedBy: string;
  uploaderName: string;
  uploadedAt: string;
}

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
  photos?: IncidentPhotoItem[];
  reporterId?: string;
  reporterName: string;
  reporterRole?: string;
  reporterAvatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  confirmationsCount: number;
  verifyTarget?: number;
  resolveVotesCount?: number;
  resolveTarget?: number;
  requireResolutionPhoto?: boolean;
  hasResolutionPhoto?: boolean;
  duplicateRadiusMeters?: number;
  maxPhotosPerIncident?: number;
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

export interface DbIncidentPhotoRow {
  id: string;
  storage_path: string;
  photo_type: IncidentPhotoType;
  caption?: string | null;
  uploaded_by: string;
  uploader_name?: string | null;
  uploaded_at: string;
}

export interface DbIncidentFeedRow {
  id: string;
  title: string | null;
  description: string | null;
  category: DbIncidentCategory;
  severity: DbIncidentSeverity;
  status: DbIncidentStatus;
  location_label: string | null;
  latitude: number;
  longitude: number;
  reporter_id?: string | null;
  reporter_name: string | null;
  reporter_avatar_url: string | null;
  verification_source: string | null;
  photo_storage_path: string | null;
  resolution_photo_storage_path?: string | null;
  photos?: DbIncidentPhotoRow[] | null;
  confirmations_count: number | null;
  resolve_votes_count?: number | null;
  has_resolution_photo?: boolean | null;
  verify_target?: number | null;
  resolve_target?: number | null;
  require_resolution_photo?: boolean | null;
  duplicate_radius_meters?: number | null;
  max_photos_per_incident?: number | null;
  comments_count?: number | null;
  created_at: string;
  updated_at: string;
}

export type DataSourceMode = 'remote' | 'offline-cache';
