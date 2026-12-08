import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { saveDraft } from '../lib/actions/draft.actions';
import { DEFAULT_CAMPUS } from '../data/campusZones';
import { REPORT_DEFAULT_TITLE, REPORT_PHOTO_BYTES_ESTIMATE } from '../lib/constants/report.constants';
import type {
  CampusId,
  IncidentCategory,
  IncidentSeverity,
} from '../lib/types/incident.types';
import type { ReportCategory } from '../lib/types/storage.types';
import type { CampusZone } from '../lib/types/map.types';
import type { Coordinates } from '../lib/types/geo.types';

export interface ReportDraftPayload {
  title: string;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  blocksEvacuation: boolean;
  photoUri: string | null;
  photoCapturedAt: string;
  coords: Coordinates | null;
}

interface UseReportSubmissionOptions {
  /** Kembalikan `true` bila pengguna sudah terautentikasi. */
  isAuthenticated: boolean;
  isOnline: boolean;
  detectedCampus: CampusZone | null;
  userId?: string;
  userName?: string;
  onRequireAuth: () => void;
  onResetComposer: () => void;
  reloadDrafts: () => Promise<unknown> | unknown;
  publishIncident: (payload: {
    title: string;
    description: string;
    category: IncidentCategory;
    severity: IncidentSeverity;
    blocksEvacuation: boolean;
    coordinates: Coordinates;
    campusId: CampusId;
    locationLabel: string;
    photoUrl?: string;
    reporterId?: string;
    reporterName: string;
  }) => Promise<unknown>;
}

/** Ubah kategori insiden ke kategori penyimpanan draf offline. */
function toReportCategory(category: IncidentCategory): ReportCategory {
  return category === 'bencana' ? 'risiko-bencana' : category;
}

/** Gabungkan judul & keterangan menjadi satu deskripsi draf. */
function composeDraftDescription(title: string, description: string): string {
  const trimmedTitle = title.trim();
  const trimmedDescription = description.trim();
  if (trimmedTitle && trimmedDescription) {
    return `${trimmedTitle}\n${trimmedDescription}`;
  }
  return trimmedTitle || trimmedDescription || REPORT_DEFAULT_TITLE;
}

/**
 * Alur simpan draf offline & publikasi laporan dari komposer.
 * Memisahkan validasi, pemanggilan aksi, dan umpan balik dialog dari UI layar.
 */
export function useReportSubmission({
  isAuthenticated,
  isOnline,
  detectedCampus,
  userId,
  userName,
  onRequireAuth,
  onResetComposer,
  reloadDrafts,
  publishIncident,
}: UseReportSubmissionOptions) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const saveOfflineDraft = useCallback(
    async (payload: ReportDraftPayload) => {
      try {
        setIsSubmitting(true);
        const now = Date.now();
        const draftId = `draft-${now}`;
        const userCoords = payload.coords ?? DEFAULT_CAMPUS.demoAnchor;

        await saveDraft({
          id: draftId,
          reportId: `rep-${now}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          coords: userCoords,
          capturedAt: payload.photoCapturedAt || new Date().toISOString(),
          category: toReportCategory(payload.category),
          description: composeDraftDescription(
            payload.title,
            payload.description
          ),
          severity: payload.severity,
          blocksEvacuation: payload.blocksEvacuation,
          photo: {
            id: `photo-${now}`,
            fileName: `photo_${now}.jpg`,
            localUri: payload.photoUri ?? undefined,
            mimeType: 'image/jpeg',
            bytes: REPORT_PHOTO_BYTES_ESTIMATE,
          },
          upload: {
            provider: 'tus',
            status: 'pending',
            objectPath: `${userId || 'guest'}/${draftId}.jpg`,
            uploadUrl: null,
            bytesUploaded: 0,
            totalBytes: REPORT_PHOTO_BYTES_ESTIMATE,
            updatedAt: new Date().toISOString(),
            error: null,
          },
        });

        await reloadDrafts();

        Alert.alert(
          'Tersimpan di Draf Offline',
          'Laporan diamankan di penyimpanan lokal dan akan disinkronkan otomatis saat perangkat kembali online.',
          [
            {
              text: 'Lihat Draf',
              onPress: () => {
                onResetComposer();
                router.push('/(tabs)/my-reports');
              },
            },
          ]
        );
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Terjadi kesalahan sistem.';
        Alert.alert('Gagal Menyimpan Draf', message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [onResetComposer, reloadDrafts, router, userId]
  );

  const submitReport = useCallback(
    async (payload: ReportDraftPayload) => {
      if (!detectedCampus) {
        Alert.alert(
          'Di Luar Denah Kampus UMM',
          'Laporan hanya dapat dikirim dari dalam area kampus UMM. Aktifkan "Tes di GKB 3" di bawah jika Anda sedang menguji dari luar kampus.'
        );
        return;
      }

      if (!payload.title.trim()) {
        Alert.alert(
          'Judul Belum Diisi',
          'Tuliskan judul singkat masalah yang Anda temukan.'
        );
        return;
      }

      if (!isOnline) {
        await saveOfflineDraft(payload);
        return;
      }

      if (!isAuthenticated) {
        onRequireAuth();
        return;
      }

      try {
        setIsSubmitting(true);
        await publishIncident({
          title: payload.title.trim(),
          description: payload.description.trim() || payload.title.trim(),
          category: payload.category,
          severity: payload.severity,
          blocksEvacuation: payload.blocksEvacuation,
          coordinates: payload.coords ?? DEFAULT_CAMPUS.demoAnchor,
          campusId: detectedCampus.id,
          locationLabel: detectedCampus.shortName,
          photoUrl: payload.photoUri ?? undefined,
          reporterId: userId,
          reporterName: userName ?? 'Sivitas UMM',
        });

        onResetComposer();

        Alert.alert(
          'Laporan Dipublikasikan',
          'Postingan laporan Anda telah tayang secara real-time di Feed dan Peta UMM.',
          [
            {
              text: 'Lihat di Feed',
              onPress: () => router.push('/(tabs)'),
            },
          ]
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      detectedCampus,
      isAuthenticated,
      isOnline,
      onRequireAuth,
      onResetComposer,
      publishIncident,
      router,
      saveOfflineDraft,
      userName,
      userId,
    ]
  );

  return { isSubmitting, submitReport, saveOfflineDraft };
}
