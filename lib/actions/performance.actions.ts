import type { IncidentItem, IncidentVoteType } from '../types/incident.types.ts';

/**
 * Konfigurasi windowing FlatList untuk menjaga 16-Millisecond Mandate (60 FPS)
 * pada lini masa berfoto resolusi tinggi.
 */
export const FEED_FLATLIST_PERF_CONFIG = {
  initialNumToRender: 4,
  maxToRenderPerBatch: 4,
  windowSize: 5,
  updateCellsBatchingPeriod: 40,
} as const;

/**
 * Konfigurasi windowing FlatList untuk daftar Aktivitas & Antrean Draf Offline.
 */
export const REPORTS_FLATLIST_PERF_CONFIG = {
  initialNumToRender: 6,
  maxToRenderPerBatch: 6,
  windowSize: 5,
  updateCellsBatchingPeriod: 50,
} as const;

/** Radius maksimum tampilan jarak kampus pada kartu feed (meter). */
export const MAX_CAMPUS_FEED_DISTANCE_METERS = 2000;

/**
 * Mengkuantisasi jarak GPS ke bilangan bulat meter terdekat serta menyaring
 * jarak di luar jangkauan kampus.
 *
 * Mencegah jitter sub-meter GPS (misal 142.18m -> 142.34m) memicu re-render
 * sia-sia pada seluruh kartu `IncidentFeedCard` yang dibungkus `React.memo`.
 */
export function quantizeCampusDistanceMeters(
  rawDistanceMeters: number | null | undefined,
  maxRadiusMeters: number = MAX_CAMPUS_FEED_DISTANCE_METERS
): number | null {
  if (rawDistanceMeters == null || !Number.isFinite(rawDistanceMeters) || rawDistanceMeters < 0) {
    return null;
  }
  if (rawDistanceMeters > maxRadiusMeters) {
    return null;
  }
  return Math.round(rawDistanceMeters);
}

export interface ComparableIncidentFeedCardProps {
  incident: IncidentItem;
  distanceMeters: number | null;
  hasUpvoted?: boolean;
  isOwnReport?: boolean;
  hasResolvedVote?: boolean;
  isHighlighted?: boolean;
  onUpvote: (incidentId: string, voteType?: IncidentVoteType) => void;
  onOpenMap: (incident: IncidentItem) => void;
  onPressDetails?: (incident: IncidentItem) => void;
  onPressAuthor?: (userId: string) => void;
  onAddPhoto?: (incident: IncidentItem, mode: 'evidence' | 'resolution') => void;
}

/**
 * Komparator O(1) `React.memo` untuk `IncidentFeedCard`.
 * Memastikan saat 1 kartu di-upvote atau disorot, kartu lainnya di viewport
 * melewati fase rekonsiliasi (< 0.1ms) demi menjaga target 60 FPS (16.6ms/frame).
 */
export function areIncidentFeedCardPropsEqual(
  prev: ComparableIncidentFeedCardProps,
  next: ComparableIncidentFeedCardProps
): boolean {
  if (Boolean(prev.hasUpvoted) !== Boolean(next.hasUpvoted)) return false;
  if (Boolean(prev.isOwnReport) !== Boolean(next.isOwnReport)) return false;
  if (Boolean(prev.hasResolvedVote) !== Boolean(next.hasResolvedVote)) return false;
  if (Boolean(prev.isHighlighted) !== Boolean(next.isHighlighted)) return false;
  if (prev.distanceMeters !== next.distanceMeters) return false;
  if (prev.onUpvote !== next.onUpvote) return false;
  if (prev.onOpenMap !== next.onOpenMap) return false;
  if (prev.onPressDetails !== next.onPressDetails) return false;
  if (prev.onPressAuthor !== next.onPressAuthor) return false;
  if (prev.onAddPhoto !== next.onAddPhoto) return false;

  if (prev.incident === next.incident) return true;

  const a = prev.incident;
  const b = next.incident;
  return (
    a.id === b.id &&
    a.status === b.status &&
    a.confirmationsCount === b.confirmationsCount &&
    (a.resolveVotesCount ?? 0) === (b.resolveVotesCount ?? 0) &&
    (a.verifyTarget ?? 3) === (b.verifyTarget ?? 3) &&
    (a.resolveTarget ?? 2) === (b.resolveTarget ?? 2) &&
    Boolean(a.hasResolutionPhoto) === Boolean(b.hasResolutionPhoto) &&
    (a.photos?.length ?? 0) === (b.photos?.length ?? 0) &&
    (a.commentsCount ?? 0) === (b.commentsCount ?? 0) &&
    a.title === b.title &&
    a.description === b.description &&
    a.photoUrl === b.photoUrl &&
    a.afterPhotoUrl === b.afterPhotoUrl &&
    a.category === b.category &&
    a.severity === b.severity &&
    a.verifiedBy === b.verifiedBy &&
    a.locationLabel === b.locationLabel &&
    a.reporterName === b.reporterName &&
    a.reporterAvatarUrl === b.reporterAvatarUrl &&
    a.createdAt === b.createdAt &&
    a.coordinates.latitude === b.coordinates.latitude &&
    a.coordinates.longitude === b.coordinates.longitude
  );
}
