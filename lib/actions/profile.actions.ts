import { BUCKET_REPORT_PHOTOS } from '../constants/storage.constants.ts';
import type { IncidentCategory, IncidentPhotoType, IncidentStatus } from '../types/incident.types.ts';
import { buildPublicUrl } from './photo.actions.ts';
import {
  mapDbCategoryToUi,
  mapDbStatusToUi,
  preparePhotoBinary,
} from './incident.actions.ts';

export interface ProfileRecord {
  id: string;
  name: string;
  email: string;
  nim: string | null;
  faculty: string | null;
  bio: string | null;
  avatarUrl: string | null;
  roles: ('student' | 'staff' | 'admin')[];
}

export interface ProfilePhotoGridItem {
  id: string;
  incidentId: string;
  incidentTitle: string;
  incidentCategory: IncidentCategory;
  incidentStatus: IncidentStatus;
  photoType: IncidentPhotoType;
  caption: string | null;
  url: string;
  uploadedAt: string;
}

export interface ProfileBundle {
  profile: ProfileRecord;
  stats: {
    reportsCount: number;
    photosCount: number;
    confirmationsGiven: number;
  };
  photos: ProfilePhotoGridItem[];
}

export interface AppSettingsRecord {
  minVerifyVotes: number;
  minResolveVotes: number;
  requireResolutionPhoto: boolean;
  duplicateRadiusMeters: number;
  maxPhotosPerIncident: number;
  updatedAt: string;
}

async function getSupabaseClient() {
  const mod = await import('../supabase.ts');
  return mod.supabase;
}

function resolvePhotoUrl(path: string, baseUrl: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return baseUrl ? buildPublicUrl(baseUrl, BUCKET_REPORT_PHOTOS, path) : path;
}

/**
 * Mengambil profil publik/sendiri lengkap dengan daftar peran (`user_roles` -> `roles`),
 * statistik kontribusi, serta grid foto yang pernah diunggah user tersebut.
 */
export async function fetchUserProfileBundle(userId: string): Promise<ProfileBundle | null> {
  const supabaseBaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';

  try {
    const supabase = await getSupabaseClient();

    const [profileRes, rolesRes, reportsCountRes, votesCountRes, photosRes] =
      await Promise.all([
        supabase
          .from('profiles')
          .select('id, name, email, nim, faculty, bio, avatar_url')
          .eq('id', userId)
          .maybeSingle(),
        supabase
          .from('user_roles')
          .select('roles(code)')
          .eq('user_id', userId),
        supabase
          .from('incidents')
          .select('id', { count: 'exact', head: true })
          .eq('reporter_id', userId),
        supabase
          .from('incident_confirmations')
          .select('incident_id', { count: 'exact', head: true })
          .eq('user_id', userId),
        supabase
          .from('incident_photos')
          .select(
            'id, incident_id, photo_type, caption, storage_path, uploaded_at, incidents(id, title, category, status)'
          )
          .eq('uploaded_by', userId)
          .eq('photo_status', 'ready')
          .order('uploaded_at', { ascending: false })
          .limit(60),
      ]);

    if (profileRes.error || !profileRes.data) {
      return null;
    }

    const p = profileRes.data as {
      id: string;
      name: string;
      email: string;
      nim: string | null;
      faculty: string | null;
      bio: string | null;
      avatar_url: string | null;
    };

    const roleCodes = ((rolesRes.data as { roles?: { code?: string } | null }[] | null) ?? [])
      .map((r) => r.roles?.code)
      .filter((code): code is 'student' | 'staff' | 'admin' =>
        code === 'student' || code === 'staff' || code === 'admin'
      );

    const photoRows =
      (photosRes.data as
        | {
            id: string;
            incident_id: string;
            photo_type: IncidentPhotoType;
            caption: string | null;
            storage_path: string;
            uploaded_at: string;
            incidents?: {
              id: string;
              title: string;
              category: string;
              status: string;
            } | null;
          }[]
        | null) ?? [];

    const photos: ProfilePhotoGridItem[] = photoRows.map((row) => ({
      id: row.id,
      incidentId: row.incident_id,
      incidentTitle: row.incidents?.title || 'Laporan Kampus',
      incidentCategory: mapDbCategoryToUi(
        (row.incidents?.category as any) || 'other'
      ),
      incidentStatus: mapDbStatusToUi((row.incidents?.status as any) || 'reported'),
      photoType: row.photo_type === 'resolution' ? 'resolution' : 'evidence',
      caption: row.caption,
      url: resolvePhotoUrl(row.storage_path, supabaseBaseUrl),
      uploadedAt: row.uploaded_at,
    }));

    return {
      profile: {
        id: p.id,
        name: p.name,
        email: p.email,
        nim: p.nim,
        faculty: p.faculty,
        bio: p.bio,
        avatarUrl: p.avatar_url,
        roles: roleCodes.length > 0 ? roleCodes : ['student'],
      },
      stats: {
        reportsCount: reportsCountRes.count ?? 0,
        photosCount: photos.length,
        confirmationsGiven: votesCountRes.count ?? 0,
      },
      photos,
    };
  } catch {
    return null;
  }
}

/**
 * Mengunggah foto profil (avatar) pengguna ke folder miliknya di bucket `report-photos`
 * sesuai aturan Storage RLS (`(storage.foldername(name))[1] = auth.uid()`) dan mengembalikan public URL.
 */
export async function uploadProfileAvatar(
  userId: string,
  localUri: string
): Promise<{ ok: boolean; publicUrl?: string; errorMessage?: string }> {
  const supabaseBaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || '';
  if (!userId) {
    return { ok: false, errorMessage: 'Sesi pengguna tidak ditemukan.' };
  }

  try {
    const binary = await preparePhotoBinary(localUri);
    if (!binary) {
      return {
        ok: false,
        errorMessage:
          'File gambar tidak valid atau melebihi batas ukuran maksimal (10 MB).',
      };
    }

    const ext =
      binary.mimeType === 'image/png'
        ? 'png'
        : binary.mimeType === 'image/webp'
        ? 'webp'
        : 'jpg';
    const storagePath = `${userId}/avatar-${Date.now()}.${ext}`;

    const supabase = await getSupabaseClient();
    const { error: uploadError } = await supabase.storage
      .from(BUCKET_REPORT_PHOTOS)
      .upload(storagePath, binary.buffer, {
        contentType: binary.mimeType,
        upsert: true,
      });

    if (uploadError) {
      return { ok: false, errorMessage: uploadError.message };
    }

    const publicUrl = buildPublicUrl(
      supabaseBaseUrl,
      BUCKET_REPORT_PHOTOS,
      storagePath
    );
    return { ok: true, publicUrl };
  } catch (err) {
    return {
      ok: false,
      errorMessage:
        err instanceof Error ? err.message : 'Gagal mengunggah foto profil.',
    };
  }
}

/**
 * Memperbarui profil pengguna pada tabel `profiles` serta menyinkronkan metadata sesi Auth.
 */
export async function updateMyProfile(
  userId: string,
  patch: {
    name: string;
    nim?: string | null;
    faculty?: string | null;
    bio?: string | null;
    avatarUrl?: string | null;
  }
): Promise<{ ok: boolean; errorMessage?: string }> {
  try {
    const supabase = await getSupabaseClient();
    const cleanName = patch.name.trim();
    if (!cleanName) {
      return { ok: false, errorMessage: 'Nama tampilan tidak boleh kosong.' };
    }

    const cleanNim = patch.nim?.trim() || null;
    const cleanFaculty = patch.faculty?.trim() || null;
    const cleanBio = patch.bio?.trim().slice(0, 160) || null;
    const cleanAvatar = patch.avatarUrl?.trim() || null;

    const { error } = await supabase
      .from('profiles')
      .update({
        name: cleanName,
        nim: cleanNim,
        faculty: cleanFaculty,
        bio: cleanBio,
        avatar_url: cleanAvatar,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) {
      return { ok: false, errorMessage: error.message };
    }

    await supabase.auth.updateUser({
      data: {
        full_name: cleanName,
        name: cleanName,
        nim: cleanNim,
        faculty: cleanFaculty,
        avatar_url: cleanAvatar,
      },
    });

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage:
        err instanceof Error ? err.message : 'Gagal memperbarui profil.',
    };
  }
}

/**
 * Membaca pengaturan sistem untuk Panel Admin (`app_settings`).
 */
export async function fetchAppSettings(): Promise<AppSettingsRecord | null> {
  try {
    const supabase = await getSupabaseClient();
    const { data, error } = await supabase
      .from('app_settings')
      .select(
        'min_verify_votes, min_resolve_votes, require_resolution_photo, duplicate_radius_meters, max_photos_per_incident, updated_at'
      )
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) return null;
    const row = data as {
      min_verify_votes: number;
      min_resolve_votes: number;
      require_resolution_photo: boolean;
      duplicate_radius_meters: number;
      max_photos_per_incident: number;
      updated_at: string;
    };

    return {
      minVerifyVotes: Number(row.min_verify_votes),
      minResolveVotes: Number(row.min_resolve_votes),
      requireResolutionPhoto: Boolean(row.require_resolution_photo),
      duplicateRadiusMeters: Number(row.duplicate_radius_meters),
      maxPhotosPerIncident: Number(row.max_photos_per_incident),
      updatedAt: row.updated_at,
    };
  } catch {
    return null;
  }
}

/**
 * Menyimpan perubahan kebijakan ambang suara oleh Admin (`app_settings`).
 */
export async function updateAppSettings(
  adminUserId: string,
  patch: Omit<AppSettingsRecord, 'updatedAt'>
): Promise<{ ok: boolean; errorMessage?: string }> {
  try {
    const supabase = await getSupabaseClient();
    const { error } = await supabase
      .from('app_settings')
      .update({
        min_verify_votes: patch.minVerifyVotes,
        min_resolve_votes: patch.minResolveVotes,
        require_resolution_photo: patch.requireResolutionPhoto,
        duplicate_radius_meters: patch.duplicateRadiusMeters,
        max_photos_per_incident: patch.maxPhotosPerIncident,
        updated_by: adminUserId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);

    if (error) {
      return { ok: false, errorMessage: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage:
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan admin.',
    };
  }
}
