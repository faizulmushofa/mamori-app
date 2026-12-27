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
  IncidentPhotoItem,
  IncidentPhotoType,
  IncidentSeverity,
  IncidentStatus,
  IncidentVoteType,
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
  coordinates: Coordinates;
  locationLabel?: string;
  photoUri?: string | null;
  photoUris?: string[];
}

export interface AddIncidentPhotoPayload {
  incidentId: string;
  photoUri: string;
  photoType: IncidentPhotoType;
  caption?: string;
}

export interface SubmitIncidentResult {
  incidentId: string | null;
  photoUrl: string | null;
  photoUrls?: string[];
  syncedRemotely: boolean;
  resolved?: boolean;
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

const UI_TO_DB_STATUS: Record<IncidentStatus, DbIncidentStatus> = {
  dilaporkan: 'reported',
  terverifikasi: 'verified',
  diteruskan: 'forwarded',
  dikerjakan: 'in_progress',
  selesai: 'resolved',
  ditolak: 'rejected',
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

export function mapUiStatusToDb(status: IncidentStatus): DbIncidentStatus {
  return UI_TO_DB_STATUS[status] ?? 'reported';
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

function resolveStorageUrl(path: string | null | undefined, baseUrl?: string): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  if (!baseUrl) return undefined;
  return buildPublicUrl(baseUrl, BUCKET_REPORT_PHOTOS, path);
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

  const photos: IncidentPhotoItem[] = Array.isArray(row.photos)
    ? row.photos
        .map((p) => {
          const url = resolveStorageUrl(p.storage_path, publicStorageBaseUrl);
          if (!url) return null;
          const item: IncidentPhotoItem = {
            id: p.id,
            url,
            photoType: p.photo_type === 'resolution' ? 'resolution' : 'evidence',
            caption: p.caption ?? undefined,
            uploadedBy: p.uploaded_by,
            uploaderName: p.uploader_name?.trim() || 'Sivitas UMM',
            uploadedAt: p.uploaded_at,
          };
          return item;
        })
        .filter((x): x is IncidentPhotoItem => x !== null)
    : [];

  const primaryEvidence =
    photos.find((p) => p.photoType === 'evidence')?.url ??
    resolveStorageUrl(row.photo_storage_path, publicStorageBaseUrl) ??
    photos[0]?.url;

  const afterPhotoUrl =
    photos.find((p) => p.photoType === 'resolution')?.url ??
    resolveStorageUrl(row.resolution_photo_storage_path, publicStorageBaseUrl);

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
    photoUrl: primaryEvidence,
    afterPhotoUrl,
    photos,
    reporterId: row.reporter_id || undefined,
    reporterName: row.reporter_name?.trim() || 'Sivitas UMM',
    reporterAvatarUrl: row.reporter_avatar_url || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    confirmationsCount: Math.max(1, Number(row.confirmations_count ?? 1)),
    verifyTarget: row.verify_target != null ? Number(row.verify_target) : 3,
    resolveVotesCount: Math.max(0, Number(row.resolve_votes_count ?? 0)),
    resolveTarget: row.resolve_target != null ? Number(row.resolve_target) : 2,
    requireResolutionPhoto: row.require_resolution_photo ?? true,
    hasResolutionPhoto: Boolean(row.has_resolution_photo ?? afterPhotoUrl),
    duplicateRadiusMeters:
      row.duplicate_radius_meters != null ? Number(row.duplicate_radius_meters) : 10,
    maxPhotosPerIncident:
      row.max_photos_per_incident != null ? Number(row.max_photos_per_incident) : 5,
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

export function decodeBase64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(clean, 'base64');
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  }
  const binaryStr = atob(clean);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Memastikan buffer benar-benar berisi header format gambar (JPEG/PNG/WebP/GIF/HEIC),
 * bukan teks error HTTP seperti "File not found" (14 byte) dari fetch(file://).
 */
export function isLikelyImageBuffer(buffer: ArrayBuffer): boolean {
  if (!buffer || buffer.byteLength < 12) return false;
  const b = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 16));
  // JPEG: FF D8 FF
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return true;
  }
  // WebP: "RIFF" .... "WEBP"
  if (
    b[0] === 0x52 &&
    b[1] === 0x49 &&
    b[2] === 0x46 &&
    b[3] === 0x46 &&
    b[8] === 0x57 &&
    b[9] === 0x45 &&
    b[10] === 0x42 &&
    b[11] === 0x50
  ) {
    return true;
  }
  // GIF: "GIF8"
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) {
    return true;
  }
  // ISO BMFF (HEIC/HEIF/AVIF): bytes 4..7 == "ftyp"
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
    return true;
  }
  return false;
}

function detectMimeFromMagicBytes(
  buffer: ArrayBuffer,
  fallbackMime: string
): string {
  const b = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 12));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return 'image/png';
  }
  if (
    b[0] === 0x52 &&
    b[1] === 0x49 &&
    b[2] === 0x46 &&
    b[3] === 0x46 &&
    b[8] === 0x57 &&
    b[9] === 0x45 &&
    b[10] === 0x42 &&
    b[11] === 0x50
  ) {
    return 'image/webp';
  }
  return fallbackMime;
}

export async function preparePhotoBinary(photoUri?: string | null): Promise<{
  buffer: ArrayBuffer;
  bytes: number;
  mimeType: string;
} | null> {
  if (!photoUri) return null;
  if (photoUri.startsWith('http://') || photoUri.startsWith('https://')) {
    return null;
  }

  let buffer: ArrayBuffer | null = null;
  let headerContentType: string | null = null;

  if (photoUri.startsWith('data:')) {
    try {
      const headerPart = photoUri.slice(5, photoUri.indexOf(','));
      headerContentType = headerPart.split(';')[0] || null;
      buffer = decodeBase64ToArrayBuffer(photoUri);
    } catch {
      buffer = null;
    }
  } else {
    const isLocalNativeUri =
      photoUri.startsWith('file://') ||
      photoUri.startsWith('content://') ||
      photoUri.startsWith('ph://') ||
      photoUri.startsWith('/');

    if (isLocalNativeUri) {
      // 1. Expo SDK 58 JSI File API (membaca byte file:// langsung tanpa jembatan fetch)
      try {
        const { File } = await import('expo-file-system');
        const nativeFile = new File(photoUri);
        const candidate = await nativeFile.arrayBuffer();
        if (isLikelyImageBuffer(candidate)) {
          buffer = candidate;
        }
      } catch {
        // Lanjut ke fallback legacy FileSystem
      }

      // 2. Fallback expo-file-system/legacy (mendukung content:// Android & Expo Go)
      if (!buffer) {
        try {
          const LegacyFS = await import('expo-file-system/legacy');
          const b64 = await LegacyFS.readAsStringAsync(photoUri, {
            encoding: LegacyFS.EncodingType?.Base64 ?? 'base64',
          });
          if (b64) {
            const candidate = decodeBase64ToArrayBuffer(b64);
            if (isLikelyImageBuffer(candidate)) {
              buffer = candidate;
            }
          }
        } catch {
          // Lanjut ke fallback terakhir bila non-native
        }
      }
    }

    // 3. Fallback Web (blob: URI) — wajib cek response.ok & magic bytes gambar
    if (!buffer && !photoUri.startsWith('file://')) {
      try {
        const response = await fetch(photoUri);
        if (response.ok) {
          headerContentType = response.headers.get('content-type');
          const candidate = await response.arrayBuffer();
          if (isLikelyImageBuffer(candidate)) {
            buffer = candidate;
          }
        }
      } catch {
        buffer = null;
      }
    }
  }

  if (!buffer || !isLikelyImageBuffer(buffer)) {
    return null;
  }

  const bytes = buffer.byteLength;
  const validation = validatePhotoSize(bytes);
  if (!validation.ok) {
    return null;
  }

  const fallbackMime = resolvePhotoMime(headerContentType, photoUri);
  const mimeType = detectMimeFromMagicBytes(buffer, fallbackMime);
  return { buffer, bytes, mimeType };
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

async function uploadAndConfirmPhoto(
  supabase: Awaited<ReturnType<typeof getSupabaseClient>>,
  supabaseBaseUrl: string,
  attachmentId: string,
  storagePath: string,
  binary: { buffer: ArrayBuffer; mimeType: string }
): Promise<{ publicUrl: string | null; resolved: boolean }> {
  const { error: uploadError } = await supabase.storage
    .from(BUCKET_REPORT_PHOTOS)
    .upload(storagePath, binary.buffer, {
      contentType: binary.mimeType,
      upsert: false,
    });

  if (uploadError) {
    return { publicUrl: null, resolved: false };
  }

  const { data: confirmData, error: confirmError } = await supabase.rpc(
    'confirm_photo_upload',
    { p_attachment_id: attachmentId }
  );

  if (confirmError) {
    return { publicUrl: null, resolved: false };
  }

  const publicUrl = supabaseBaseUrl
    ? buildPublicUrl(supabaseBaseUrl, BUCKET_REPORT_PHOTOS, storagePath)
    : null;

  const resolved = Boolean(
    confirmData && typeof confirmData === 'object' && 'resolved' in confirmData
      ? (confirmData as { resolved?: boolean }).resolved
      : false
  );

  return { publicUrl, resolved };
}

/**
 * Kirim laporan baru (mendukung 1 atau banyak foto sekaligus) ke Supabase.
 */
export async function submitIncidentToSupabase(
  payload: CreateIncidentPayload
): Promise<SubmitIncidentResult> {
  const supabaseBaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';

  try {
    const supabase = await getSupabaseClient();
    const dbCategory = mapUiCategoryToDb(payload.category);
    const dbSeverity = mapUiSeverityToDb(payload.severity);

    const uris = payload.photoUris?.length
      ? payload.photoUris
      : payload.photoUri
      ? [payload.photoUri]
      : [];

    const firstBinary = await preparePhotoBinary(uris[0]);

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
      p_location_label: payload.locationLabel ?? 'UMM Kampus 3',
      p_incident_id: null,
      p_photo_type: 'evidence',
      p_photo_caption: null,
      p_photo_file_bytes: firstBinary?.bytes ?? null,
      p_photo_mime: firstBinary?.mimeType ?? null,
    });

    const rpcResult = data as {
      incident_id?: string;
      attachment_id?: string | null;
      storage_path?: string | null;
    } | null;

    if (error || !rpcResult?.incident_id) {
      return { incidentId: null, photoUrl: null, syncedRemotely: false };
    }

    const incidentId = String(rpcResult.incident_id);
    const uploadedPhotoUrls: string[] = [];

    if (firstBinary && rpcResult.attachment_id && rpcResult.storage_path) {
      const uploaded = await uploadAndConfirmPhoto(
        supabase,
        supabaseBaseUrl,
        String(rpcResult.attachment_id),
        String(rpcResult.storage_path),
        firstBinary
      );
      if (uploaded.publicUrl) {
        uploadedPhotoUrls.push(uploaded.publicUrl);
      }
    }

    // Unggah foto tambahan (slide ke-2 dst) ke incident_id yang sama
    for (let i = 1; i < uris.length; i++) {
      const extraResult = await addIncidentPhotoToSupabase({
        incidentId,
        photoUri: uris[i],
        photoType: 'evidence',
      });
      if (extraResult.photoUrl) {
        uploadedPhotoUrls.push(extraResult.photoUrl);
      }
    }

    return {
      incidentId,
      photoUrl: uploadedPhotoUrls[0] ?? null,
      photoUrls: uploadedPhotoUrls,
      syncedRemotely: true,
    };
  } catch {
    return { incidentId: null, photoUrl: null, syncedRemotely: false };
  }
}

/**
 * Menggabungkan foto bukti tambahan ('evidence') atau foto bukti selesai ('resolution')
 * dari sivitas mana pun ke sebuah laporan yang sudah ada.
 */
export async function addIncidentPhotoToSupabase(
  payload: AddIncidentPhotoPayload
): Promise<{
  ok: boolean;
  photoUrl: string | null;
  resolved: boolean;
  errorMessage?: string;
}> {
  const supabaseBaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';

  try {
    const supabase = await getSupabaseClient();
    const binary = await preparePhotoBinary(payload.photoUri);
    if (!binary) {
      return {
        ok: false,
        photoUrl: null,
        resolved: false,
        errorMessage: 'Berkas foto tidak valid atau melebihi batas 10 MB.',
      };
    }

    const { data, error } = await supabase.rpc('submit_report_v2', {
      p_title: '',
      p_description: '',
      p_category: 'other',
      p_longitude: 0,
      p_latitude: 0,
      p_severity: 'medium',
      p_location_label: null,
      p_incident_id: payload.incidentId,
      p_photo_type: payload.photoType,
      p_photo_caption: payload.caption?.trim().slice(0, 140) || null,
      p_photo_file_bytes: binary.bytes,
      p_photo_mime: binary.mimeType,
    });

    const rpcResult = data as {
      attachment_id?: string | null;
      storage_path?: string | null;
    } | null;

    if (error || !rpcResult?.attachment_id || !rpcResult?.storage_path) {
      return {
        ok: false,
        photoUrl: null,
        resolved: false,
        errorMessage: error?.message || 'Gagal menyiapkan unggahan foto.',
      };
    }

    const uploaded = await uploadAndConfirmPhoto(
      supabase,
      supabaseBaseUrl,
      String(rpcResult.attachment_id),
      String(rpcResult.storage_path),
      binary
    );

    if (!uploaded.publicUrl) {
      return {
        ok: false,
        photoUrl: null,
        resolved: false,
        errorMessage: 'Gagal mengunggah foto ke penyimpanan cloud.',
      };
    }

    return {
      ok: true,
      photoUrl: uploaded.publicUrl,
      resolved: uploaded.resolved,
    };
  } catch (err) {
    return {
      ok: false,
      photoUrl: null,
      resolved: false,
      errorMessage: err instanceof Error ? err.message : 'Gagal mengunggah foto.',
    };
  }
}

/**
 * Membaca daftar suara ('still_there' & 'resolved') milik pengguna aktif langsung dari DB
 * agar pergantian akun pada perangkat yang sama tidak mewarisi state upvote akun sebelumnya.
 */
export async function fetchUserConfirmationVotes(userId: string): Promise<{
  upvotedIds: Record<string, boolean>;
  resolvedVotedIds: Record<string, boolean>;
}> {
  const empty = {
    upvotedIds: {} as Record<string, boolean>,
    resolvedVotedIds: {} as Record<string, boolean>,
  };
  if (!userId) return empty;

  try {
    const supabase = await getSupabaseClient();
    const { data, error } = await supabase
      .from('incident_confirmations')
      .select('incident_id, vote_type')
      .eq('user_id', userId);

    if (error || !Array.isArray(data)) return empty;

    const upvotedIds: Record<string, boolean> = {};
    const resolvedVotedIds: Record<string, boolean> = {};
    for (const row of data as {
      incident_id?: string;
      vote_type?: string;
    }[]) {
      if (!row.incident_id) continue;
      if (row.vote_type === 'resolved') {
        resolvedVotedIds[row.incident_id] = true;
      } else if (row.vote_type === 'still_there') {
        upvotedIds[row.incident_id] = true;
      }
    }

    return { upvotedIds, resolvedVotedIds };
  } catch {
    return empty;
  }
}

/**
 * Toggle konfirmasi publik ("Masih ada" atau "Sudah beres") melalui RPC `toggle_incident_confirmation`.
 */
export async function toggleIncidentConfirmationRemote(
  incidentId: string,
  voteType: IncidentVoteType = 'still_there'
): Promise<{
  upvoted: boolean;
  resolvedVoted: boolean;
  confirmationsCount: number;
  resolveVotesCount: number;
  status?: IncidentStatus;
} | null> {
  if (incidentId.startsWith('local-')) {
    return null;
  }

  try {
    const supabase = await getSupabaseClient();
    const { data, error } = await supabase.rpc('toggle_incident_confirmation', {
      p_incident_id: incidentId,
      p_vote_type: voteType,
    });

    if (error || !data) return null;
    const d = data as {
      upvoted?: boolean;
      resolved_voted?: boolean;
      confirmations_count?: number;
      resolve_votes_count?: number;
      status?: DbIncidentStatus;
    };

    return {
      upvoted: Boolean(d.upvoted),
      resolvedVoted: Boolean(d.resolved_voted),
      confirmationsCount: Number(d.confirmations_count ?? 1),
      resolveVotesCount: Number(d.resolve_votes_count ?? 0),
      status: d.status ? mapDbStatusToUi(d.status) : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Pembaruan status langsung oleh Staf / Admin melalui RPC `update_incident_status`.
 */
export async function updateIncidentStatusRemote(
  incidentId: string,
  status: IncidentStatus,
  note?: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  try {
    const supabase = await getSupabaseClient();
    const { error } = await supabase.rpc('update_incident_status', {
      p_incident_id: incidentId,
      p_status: mapUiStatusToDb(status),
      p_note: note?.trim() || null,
    });

    if (error) {
      return { ok: false, errorMessage: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : 'Gagal memperbarui status.',
    };
  }
}

export interface IncidentCommentItem {
  id: string;
  incidentId: string;
  userId: string;
  userName: string;
  body: string;
  createdAt: string;
}

/**
 * Menghapus postingan laporan milik sendiri (atau oleh admin) beserta file foto di Storage.
 */
export async function deleteIncidentRemote(
  incidentId: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (!incidentId || incidentId.startsWith('local-')) {
    return { ok: true };
  }

  try {
    const supabase = await getSupabaseClient();

    // Ambil daftar path foto dulu sebelum baris ikut terhapus lewat ON DELETE CASCADE
    const { data: photoRows } = await supabase
      .from('incident_photos')
      .select('storage_path')
      .eq('incident_id', incidentId);

    const { error } = await supabase
      .from('incidents')
      .delete()
      .eq('id', incidentId);

    if (error) {
      return { ok: false, errorMessage: error.message };
    }

    const paths = Array.isArray(photoRows)
      ? photoRows
          .map((r) => (r as { storage_path?: string }).storage_path)
          .filter((p): p is string => Boolean(p))
      : [];

    if (paths.length > 0) {
      await supabase.storage
        .from(BUCKET_REPORT_PHOTOS)
        .remove(paths)
        .catch(() => {});
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage:
        err instanceof Error ? err.message : 'Gagal menghapus postingan.',
    };
  }
}

/**
 * Membaca daftar komentar suatu laporan dari `incident_comments`.
 */
export async function fetchIncidentComments(
  incidentId: string
): Promise<IncidentCommentItem[]> {
  if (!incidentId || incidentId.startsWith('local-')) return [];

  try {
    const supabase = await getSupabaseClient();
    const { data, error } = await supabase
      .from('incident_comments')
      .select('id, incident_id, user_id, body, created_at, profiles(name)')
      .eq('incident_id', incidentId)
      .order('created_at', { ascending: true });

    if (error || !Array.isArray(data)) return [];

    return data.map((row) => {
      const r = row as {
        id: string;
        incident_id: string;
        user_id: string;
        body: string;
        created_at: string;
        profiles?: { name?: string | null } | { name?: string | null }[] | null;
      };
      const profileName = Array.isArray(r.profiles)
        ? r.profiles[0]?.name
        : r.profiles?.name;
      return {
        id: r.id,
        incidentId: r.incident_id,
        userId: r.user_id,
        userName: profileName?.trim() || 'Sivitas UMM',
        body: r.body,
        createdAt: r.created_at,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Menambahkan komentar baru ke suatu laporan.
 */
export async function addIncidentCommentRemote(input: {
  incidentId: string;
  userId: string;
  body: string;
}): Promise<{ ok: boolean; comment?: IncidentCommentItem; errorMessage?: string }> {
  const cleanBody = input.body.trim().slice(0, 500);
  if (!cleanBody) {
    return { ok: false, errorMessage: 'Komentar tidak boleh kosong.' };
  }

  try {
    const supabase = await getSupabaseClient();
    const { data, error } = await supabase
      .from('incident_comments')
      .insert({
        incident_id: input.incidentId,
        user_id: input.userId,
        body: cleanBody,
      })
      .select('id, incident_id, user_id, body, created_at, profiles(name)')
      .single();

    if (error || !data) {
      return {
        ok: false,
        errorMessage: error?.message || 'Gagal mengirim komentar.',
      };
    }

    const r = data as {
      id: string;
      incident_id: string;
      user_id: string;
      body: string;
      created_at: string;
      profiles?: { name?: string | null } | { name?: string | null }[] | null;
    };
    const profileName = Array.isArray(r.profiles)
      ? r.profiles[0]?.name
      : r.profiles?.name;

    return {
      ok: true,
      comment: {
        id: r.id,
        incidentId: r.incident_id,
        userId: r.user_id,
        userName: profileName?.trim() || 'Sivitas UMM',
        body: r.body,
        createdAt: r.created_at,
      },
    };
  } catch (err) {
    return {
      ok: false,
      errorMessage:
        err instanceof Error ? err.message : 'Gagal mengirim komentar.',
    };
  }
}

/**
 * Menghapus komentar milik sendiri (atau oleh admin).
 */
export async function deleteIncidentCommentRemote(
  commentId: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  try {
    const supabase = await getSupabaseClient();
    const { error } = await supabase
      .from('incident_comments')
      .delete()
      .eq('id', commentId);

    if (error) {
      return { ok: false, errorMessage: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage:
        err instanceof Error ? err.message : 'Gagal menghapus komentar.',
    };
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
          { event: '*', schema: 'public', table: 'incident_photos' },
          () => onRealtimeChange()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'incident_confirmations' },
          () => onRealtimeChange()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'status_events' },
          () => onRealtimeChange()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'incident_comments' },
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
