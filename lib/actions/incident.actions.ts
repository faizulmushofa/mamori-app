import { UMM_CAMPUSES } from '../../data/campusZones.ts';
import {
  BUCKET_REPORT_PHOTOS,
  SUPPORTED_PHOTO_MIME,
} from '../constants/storage.constants.ts';
import type { Coordinates } from '../types/geo.types.ts';
import type {
  CampusId,
  DataSourceMode,
  DbIncidentCategory,
  DbIncidentFeedRow,
  DbIncidentSeverity,
  DbIncidentStatus,
  IncidentCategory,
  IncidentItem,
  IncidentSeverity,
  IncidentStatus,
} from '../types/incident.types.ts';
import { isPointInsidePolygon } from './geo.actions.ts';
import { loadCachedIncidents, saveCachedIncidents } from './cache.actions.ts';
import { buildPublicUrl, validatePhotoSize } from './photo.actions.ts';

export interface FetchIncidentsResult {
  items: IncidentItem[];
  source: DataSourceMode;
  isReachable: boolean;
}

export interface CreateIncidentPayload {
  title: string;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  blocksEvacuation: boolean;
  coordinates: Coordinates;
  locationLabel?: string;
  photoUri?: string | null;
}

export interface SubmitIncidentResult {
  incidentId: string | null;
  photoUrl: string | null;
  syncedRemotely: boolean;
}

const DB_TO_UI_CATEGORY: Record<DbIncidentCategory, IncidentCategory> = {
  facility: 'fasilitas',
  cleanliness: 'kebersihan',
  drainage: 'drainase',
  tree: 'pohon',
  electrical: 'listrik',
  disaster_risk: 'bencana',
  other: 'lainnya',
};

const UI_TO_DB_CATEGORY: Record<IncidentCategory, DbIncidentCategory> = {
  fasilitas: 'facility',
  kebersihan: 'cleanliness',
  drainase: 'drainage',
  pohon: 'tree',
  listrik: 'electrical',
  bencana: 'disaster_risk',
  lainnya: 'other',
};

const DB_TO_UI_SEVERITY: Record<DbIncidentSeverity, IncidentSeverity> = {
  low: 'rendah',
  medium: 'sedang',
  high: 'tinggi',
};

const UI_TO_DB_SEVERITY: Record<IncidentSeverity, DbIncidentSeverity> = {
  rendah: 'low',
  sedang: 'medium',
  tinggi: 'high',
};

const DB_TO_UI_STATUS: Record<DbIncidentStatus, IncidentStatus> = {
  reported: 'dilaporkan',
  verified: 'terverifikasi',
  forwarded: 'diteruskan',
  in_progress: 'dikerjakan',
  resolved: 'selesai',
  rejected: 'ditolak',
  reopened: 'dilaporkan',
};

export function mapDbCategoryToUi(category: DbIncidentCategory): IncidentCategory {
  return DB_TO_UI_CATEGORY[category] ?? 'lainnya';
}

export function mapUiCategoryToDb(category: IncidentCategory): DbIncidentCategory {
  return UI_TO_DB_CATEGORY[category] ?? 'other';
}

export function mapDbSeverityToUi(severity: DbIncidentSeverity): IncidentSeverity {
  return DB_TO_UI_SEVERITY[severity] ?? 'sedang';
}

export function mapUiSeverityToDb(severity: IncidentSeverity): DbIncidentSeverity {
  return UI_TO_DB_SEVERITY[severity] ?? 'medium';
}

export function mapDbStatusToUi(status: DbIncidentStatus): IncidentStatus {
  return DB_TO_UI_STATUS[status] ?? 'dilaporkan';
}

export function resolveCampusIdForCoords(
  latitude: number,
  longitude: number
): CampusId {
  const matched = UMM_CAMPUSES.find((campus) =>
    isPointInsidePolygon({ latitude, longitude }, campus.boundary)
  );
  return matched?.id ?? 'umm-3';
}

/**
 * Konversi murni baris `incidents_feed_view` PostGIS menjadi objek `IncidentItem` siap pakai di UI.
 */
export function mapFeedViewRowToIncident(
  row: DbIncidentFeedRow,
  publicStorageBaseUrl?: string
): IncidentItem {
  const campusId = resolveCampusIdForCoords(row.latitude, row.longitude);
  const matchedCampus = UMM_CAMPUSES.find((c) => c.id === campusId);

  let photoUrl: string | undefined;
  if (row.photo_storage_path) {
    if (row.photo_storage_path.startsWith('http')) {
      photoUrl = row.photo_storage_path;
    } else if (publicStorageBaseUrl) {
      photoUrl = buildPublicUrl(
        publicStorageBaseUrl,
        BUCKET_REPORT_PHOTOS,
        row.photo_storage_path
      );
    }
  }

  return {
    id: row.id,
    campusId,
    title: row.title?.trim() || 'Laporan Fasilitas Kampus',
    description: row.description?.trim() || '',
    category: mapDbCategoryToUi(row.category),
    severity: mapDbSeverityToUi(row.severity),
    status: mapDbStatusToUi(row.status),
    coordinates: {
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
    },
    locationLabel:
      row.location_label?.trim() || matchedCampus?.shortName || 'UMM Kampus 3',
    photoUrl,
    reporterId: row.reporter_id || undefined,
    reporterName: row.reporter_name?.trim() || 'Sivitas UMM',
    reporterAvatarUrl: row.reporter_avatar_url || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    evacuationBarrier: Boolean(row.blocks_evacuation),
    confirmationsCount: Math.max(1, Number(row.confirmations_count ?? 1)),
    commentsCount: Math.max(0, Number(row.comments_count ?? 0)),
    verifiedBy:
      row.verification_source === 'resmi'
        ? 'resmi'
        : row.verification_source === 'komunitas'
        ? 'komunitas'
        : row.status === 'verified' ||
          row.status === 'in_progress' ||
          row.status === 'resolved'
        ? 'resmi'
        : undefined,
  };
}

async function getSupabaseClient() {
  const mod = await import('../supabase.ts');
  return mod.supabase;
}

function resolvePhotoMime(contentType: string | null, uri: string): string {
  const rawType = contentType?.split(';')[0]?.trim().toLowerCase() || '';
  const normalized = rawType === 'image/jpg' ? 'image/jpeg' : rawType;
  if (normalized && SUPPORTED_PHOTO_MIME[normalized]) {
    return normalized;
  }

  const lowerUri = uri.toLowerCase();
  if (lowerUri.includes('.png') || lowerUri.startsWith('data:image/png')) {
    return 'image/png';
  }
  if (lowerUri.includes('.webp') || lowerUri.startsWith('data:image/webp')) {
    return 'image/webp';
  }
  return 'image/jpeg';
}

async function preparePhotoBinary(photoUri?: string | null): Promise<{
  buffer: ArrayBuffer;
  bytes: number;
  mimeType: string;
} | null> {
  if (!photoUri) return null;
  if (photoUri.startsWith('http://') || photoUri.startsWith('https://')) {
    return null;
  }

  try {
    const response = await fetch(photoUri);
    const buffer = await response.arrayBuffer();
    const bytes = buffer.byteLength;
    const validation = validatePhotoSize(bytes);
    if (!validation.ok) {
      return null;
    }
    const mimeType = resolvePhotoMime(
      response.headers.get('content-type'),
      photoUri
    );
    return { buffer, bytes, mimeType };
  } catch {
    return null;
  }
}

/**
 * Membedakan kegagalan jaringan asli (HP offline / timeout / DNS gagal) dari error
 * respons server PostgREST/Postgres (misal PGRST205 atau 42501).
 */
export function isTransportOrNetworkError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as { message?: string; code?: string; status?: number };

  if (typeof errObj.status === 'number' && errObj.status >= 500) {
    return true;
  }

  // Kode error PostgREST/Postgres menandakan server MERESPONS (Online)
  if (typeof errObj.code === 'string' && errObj.code.trim().length > 0) {
    return false;
  }

  const msg = (errObj.message || '').toLowerCase();
  return (
    msg.includes('network') ||
    msg.includes('failed to fetch') ||
    msg.includes('fetch') ||
    msg.includes('timeout') ||
    msg.includes('abort') ||
    msg.includes('offline') ||
    msg.includes('internet') ||
    msg.includes('econn') ||
    msg.includes('enotfound')
  );
}

/**
 * Ambil seluruh daftar insiden langsung dari Supabase (`incidents_feed_view`) tanpa dummy lokal.
 */
export async function fetchIncidentsWithFallback(): Promise<FetchIncidentsResult> {
  const supabaseBaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const cached = await loadCachedIncidents();
    return {
      items: cached ?? [],
      source: 'offline-cache',
      isReachable: false,
    };
  }

  try {
    const supabase = await getSupabaseClient();
    const { data, error } = await supabase
      .from('incidents_feed_view')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      if (isTransportOrNetworkError(error)) {
        const cached = await loadCachedIncidents();
        return {
          items: cached ?? [],
          source: 'offline-cache',
          isReachable: false,
        };
      }

      const { error: pingErr } = await supabase
        .from('incidents')
        .select('id')
        .limit(1);

      if (pingErr && isTransportOrNetworkError(pingErr)) {
        const cached = await loadCachedIncidents();
        return {
          items: cached ?? [],
          source: 'offline-cache',
          isReachable: false,
        };
      }

      const cached = await loadCachedIncidents();
      return {
        items: cached ?? [],
        source: 'remote',
        isReachable: true,
      };
    }

    const remoteItems = ((data as DbIncidentFeedRow[]) || []).map((row) =>
      mapFeedViewRowToIncident(row, supabaseBaseUrl)
    );

    await saveCachedIncidents(remoteItems);
    return {
      items: remoteItems,
      source: 'remote',
      isReachable: true,
    };
  } catch {
    const cached = await loadCachedIncidents();
    return {
      items: cached ?? [],
      source: 'offline-cache',
      isReachable: false,
    };
  }
}

/**
 * Kirim laporan baru ke Supabase melalui RPC `submit_report_v2` dan unggah foto ke bucket `report-photos`.
 */
export async function submitIncidentToSupabase(
  payload: CreateIncidentPayload
): Promise<SubmitIncidentResult> {
  const supabaseBaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';

  try {
    const supabase = await getSupabaseClient();
    const dbCategory = mapUiCategoryToDb(payload.category);
    const dbSeverity = mapUiSeverityToDb(payload.severity);
    const photoBinary = await preparePhotoBinary(payload.photoUri);

    const { data, error } = await supabase.rpc('submit_report_v2', {
      p_title: payload.title.trim(),
      p_description: (payload.description.trim() || payload.title.trim()).slice(
        0,
        280
      ),
      p_category: dbCategory,
      p_longitude: payload.coordinates.longitude,
      p_latitude: payload.coordinates.latitude,
      p_severity: dbSeverity,
      p_blocks_evacuation: payload.blocksEvacuation,
      p_location_label: payload.locationLabel ?? 'UMM Kampus 3',
      p_incident_id: null,
      p_photo_file_bytes: photoBinary?.bytes ?? null,
      p_photo_mime: photoBinary?.mimeType ?? null,
    });

    let rpcResult = data as {
      incident_id?: string;
      attachment_id?: string | null;
      storage_path?: string | null;
    } | null;

    if (error || !rpcResult?.incident_id) {
      const { data: v1Data, error: v1Error } = await supabase.rpc(
        'submit_report',
        {
          p_category: dbCategory,
          p_longitude: payload.coordinates.longitude,
          p_latitude: payload.coordinates.latitude,
          p_severity: dbSeverity,
          p_description: (
            payload.description.trim() || payload.title.trim()
          ).slice(0, 280),
          p_blocks_evacuation: payload.blocksEvacuation,
          p_incident_id: null,
          p_report_type: 'initial',
          p_photo_file_bytes: photoBinary?.bytes ?? null,
          p_photo_mime: photoBinary?.mimeType ?? null,
        }
      );

      if (v1Error || !v1Data?.incident_id) {
        return { incidentId: null, photoUrl: null, syncedRemotely: false };
      }

      rpcResult = v1Data as {
        incident_id?: string;
        attachment_id?: string | null;
        storage_path?: string | null;
      };
    }

    let uploadedPhotoUrl: string | null = null;
    if (
      photoBinary &&
      rpcResult.attachment_id &&
      rpcResult.storage_path
    ) {
      const storagePath = String(rpcResult.storage_path);
      const { error: uploadError } = await supabase.storage
        .from(BUCKET_REPORT_PHOTOS)
        .upload(storagePath, photoBinary.buffer, {
          contentType: photoBinary.mimeType,
          upsert: false,
        });

      if (!uploadError) {
        const { error: confirmError } = await supabase.rpc(
          'confirm_photo_upload',
          {
            p_attachment_id: rpcResult.attachment_id,
          }
        );

        if (!confirmError && supabaseBaseUrl) {
          uploadedPhotoUrl = buildPublicUrl(
            supabaseBaseUrl,
            BUCKET_REPORT_PHOTOS,
            storagePath
          );
        }
      }
    }

    return {
      incidentId: String(rpcResult.incident_id),
      photoUrl: uploadedPhotoUrl,
      syncedRemotely: true,
    };
  } catch {
    return { incidentId: null, photoUrl: null, syncedRemotely: false };
  }
}

/**
 * Toggle konfirmasi "Masih ada" di Supabase melalui RPC `toggle_incident_confirmation`.
 */
export async function toggleIncidentConfirmationRemote(
  incidentId: string
): Promise<{ upvoted: boolean; confirmationsCount: number } | null> {
  if (incidentId.startsWith('local-')) {
    return null;
  }

  try {
    const supabase = await getSupabaseClient();
    const { data, error } = await supabase.rpc('toggle_incident_confirmation', {
      p_incident_id: incidentId,
    });

    if (error || !data) return null;
    return {
      upvoted: Boolean(data.upvoted),
      confirmationsCount: Number(data.confirmations_count ?? 1),
    };
  } catch {
    return null;
  }
}

/**
 * Langganan perubahan real-time Supabase WebSocket dengan fungsi cleanup anti-memory-leak.
 */
export function subscribeToRealtimeIncidents(onRealtimeChange: () => void): () => void {
  let active = true;
  let cleanupChannel: (() => void) | null = null;

  getSupabaseClient()
    .then((supabase) => {
      if (!active) return;
      const channel = supabase
        .channel('mamori-incidents-live')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'incidents' },
          () => onRealtimeChange()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'reports' },
          () => onRealtimeChange()
        )
        .subscribe();

      cleanupChannel = () => {
        supabase.removeChannel(channel);
      };
    })
    .catch(() => {});

  return () => {
    active = false;
    cleanupChannel?.();
  };
}
