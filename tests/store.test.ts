import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createMamoriStore } from '../stores/createMamoriStore.ts';
import {
  mapFeedViewRowToIncident,
  isTransportOrNetworkError,
} from '../lib/actions/incident.actions.ts';
import { sanitizeCachedIncidents } from '../lib/actions/cache.actions.ts';
import { getThemeColors } from '../styles/theme.ts';
import type { IncidentItem } from '../lib/types/incident.types.ts';
import type { ReportDraft } from '../lib/types/storage.types.ts';

const TEST_INCIDENTS: IncidentItem[] = [
  {
    id: '00000000-0000-0000-0000-000000000101',
    campusId: 'umm-3',
    title: 'Lampu Tangga Darurat GKB III Lantai 4 Mati Total',
    description: 'Area gelap dan membahayakan mahasiswa saat turun kelas malam.',
    category: 'bencana',
    severity: 'tinggi',
    status: 'terverifikasi',
    locationLabel: 'GKB III • UMM Kampus 3',
    coordinates: { latitude: -7.921182, longitude: 112.599301 },
    reporterName: 'Rani Pratama',
    createdAt: '2026-12-07T02:00:00Z',
    updatedAt: '2026-12-07T02:30:00Z',
    confirmationsCount: 14,
  },
];

function createTestStore(initialDrafts: ReportDraft[] = []) {
  let storedDrafts = [...initialDrafts];
  let cachedUpvotes: Record<string, boolean> = {};
  const syncedPayloads: string[] = [];

  const store = createMamoriStore({
    fetchIncidents: async () => ({
      items: TEST_INCIDENTS.map((item) => ({ ...item })),
      source: 'remote',
      isReachable: true,
    }),
    submitIncidentRemote: async (input) => {
      syncedPayloads.push(input.title);
      return {
        incidentId: `remote-${syncedPayloads.length}`,
        syncedRemotely: true,
      };
    },
    toggleUpvoteRemote: async (_id, voteType) => ({
      upvoted: voteType !== 'resolved',
      resolvedVoted: voteType === 'resolved',
      confirmationsCount: 25,
      resolveVotesCount: voteType === 'resolved' ? 2 : 0,
      status: voteType === 'resolved' ? 'selesai' : undefined,
    }),
    saveCachedIncidents: async () => {},
    loadCachedUpvotes: async () => ({ ...cachedUpvotes }),
    saveCachedUpvotes: async (map) => {
      cachedUpvotes = { ...map };
    },
    listLocalDrafts: async () => [...storedDrafts],
    deleteLocalDraft: async (draftId) => {
      storedDrafts = storedDrafts.filter((d) => d.id !== draftId);
    },
  });

  return { store, getStoredDrafts: () => storedDrafts, syncedPayloads };
}

describe('Zustand UDF Store — Immutability, Optimistic Upvote & Offline Auto-Sync', () => {
  test('toggleUpvote memperbarui state secara immutable dan menyelaraskan hasil server', async () => {
    const { store } = createTestStore();
    await store.getState().hydrateStore();

    const beforeList = store.getState().incidents;
    const targetId = TEST_INCIDENTS[0].id;
    const beforeItem = beforeList.find((i) => i.id === targetId)!;

    await store.getState().toggleUpvote(targetId);

    const afterList = store.getState().incidents;
    const afterItem = afterList.find((i) => i.id === targetId)!;

    assert.notEqual(
      beforeList,
      afterList,
      'Array incidents harus diganti referensi baru (tanpa mutasi langsung)'
    );
    assert.equal(beforeItem.confirmationsCount, 14);
    assert.equal(afterItem.confirmationsCount, 25);
    assert.equal(store.getState().upvotedIds[targetId], true);
  });

  test('transisi koneksi offline -> online memicu auto-sync draf di background + banner progres', async () => {
    const sampleDraft: ReportDraft = {
      id: 'draft-umm-1',
      reportId: 'rep-umm-1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      coords: { latitude: -7.91942, longitude: 112.59552 },
      capturedAt: new Date().toISOString(),
      category: 'listrik',
      description: 'Lampu Selasar GKB 1 Mati\nKondisi gelap saat hujan deras',
      severity: 'sedang',
      photo: {
        id: 'photo-1',
        fileName: 'bukti.jpg',
        mimeType: 'image/jpeg',
        bytes: 204800,
      },
      upload: {
        provider: 'tus',
        status: 'pending',
        objectPath: 'user-1/draft-umm-1.jpg',
        uploadUrl: null,
        bytesUploaded: 0,
        totalBytes: 204800,
        updatedAt: new Date().toISOString(),
        error: null,
      },
    };

    const { store, getStoredDrafts, syncedPayloads } = createTestStore([
      sampleDraft,
    ]);

    const seenBannerStates: string[] = [];
    const unsubscribe = store.subscribe((state) => {
      if (
        seenBannerStates[seenBannerStates.length - 1] !==
        state.syncBanner.status
      ) {
        seenBannerStates.push(state.syncBanner.status);
      }
    });

    // Mulai dari kondisi Offline
    await store.getState().setConnectivity(false);
    assert.equal(store.getState().isOnline, false);
    assert.equal(store.getState().dataSource, 'offline-cache');

    // Pulihkan koneksi ke Online dengan user sudah terautentikasi -> Auto-Sync jalan!
    await store.getState().setConnectivity(true, {
      canAutoSync: true,
      reporterName: 'Ahmad Faizul',
    });

    assert.equal(syncedPayloads.length, 1);
    assert.equal(syncedPayloads[0], 'Lampu Selasar GKB 1 Mati');
    assert.equal(getStoredDrafts().length, 0, 'Draf lokal dihapus usai sukses');
    assert.ok(
      seenBannerStates.includes('syncing'),
      'Banner sempat berstatus syncing selama proses berlangsung'
    );
    assert.equal(store.getState().syncBanner.status, 'completed');

    store.getState().dismissSyncBanner();
    unsubscribe();
  });
});

describe('Mapper PostGIS View -> IncidentItem UI', () => {
  test('memetakan enum bahasa Inggris & koordinat PostGIS ke model UI UMM Kampus 3', () => {
    const mapped = mapFeedViewRowToIncident(
      {
        id: 'uuid-test-1',
        title: 'Tangga Darurat GKB III Licin',
        description: 'Air hujan masuk dari jendela lantai 3.',
        category: 'disaster_risk',
        severity: 'high',
        status: 'verified',
        location_label: 'GKB III UMM',
        latitude: -7.91942,
        longitude: 112.59552,
        reporter_name: 'Rani Pratama',
        reporter_avatar_url: null,
        verification_source: 'resmi',
        photo_storage_path: 'user-1/photo-abc.jpg',
        photos: [
          {
            id: 'p-1',
            storage_path: 'user-1/photo-abc.jpg',
            photo_type: 'evidence',
            uploaded_by: 'user-1',
            uploader_name: 'Rani Pratama',
            uploaded_at: '2026-12-07T03:00:00Z',
          },
          {
            id: 'p-2',
            storage_path: 'user-2/photo-fix.jpg',
            photo_type: 'resolution',
            uploaded_by: 'user-2',
            uploader_name: 'Budi',
            uploaded_at: '2026-12-07T04:00:00Z',
          },
        ],
        confirmations_count: 8,
        resolve_votes_count: 1,
        has_resolution_photo: true,
        verify_target: 3,
        resolve_target: 2,
        comments_count: 1,
        created_at: '2026-12-07T03:00:00Z',
        updated_at: '2026-12-07T03:10:00Z',
      },
      'https://example.supabase.co'
    );

    assert.equal(mapped.category, 'bencana');
    assert.equal(mapped.severity, 'tinggi');
    assert.equal(mapped.status, 'terverifikasi');
    assert.equal(mapped.campusId, 'umm-3');
    assert.equal(
      mapped.photoUrl,
      'https://example.supabase.co/storage/v1/object/public/report-photos/user-1/photo-abc.jpg'
    );
    assert.equal(
      mapped.afterPhotoUrl,
      'https://example.supabase.co/storage/v1/object/public/report-photos/user-2/photo-fix.jpg'
    );
    assert.equal(mapped.photos?.length, 2);
    assert.equal(mapped.verifyTarget, 3);
    assert.equal(mapped.resolveTarget, 2);
    assert.equal(mapped.resolveVotesCount, 1);
    assert.equal(mapped.hasResolutionPhoto, true);
    assert.equal(mapped.confirmationsCount, 8);
  });
});

describe('Deteksi Jaringan vs Error Skema Supabase', () => {
  test('error PostgREST (PGRST205 / tabel belum dimigrasi) dianggap Online, sedangkan error jaringan dianggap Offline', () => {
    assert.equal(
      isTransportOrNetworkError({
        code: 'PGRST205',
        message: "Could not find the table 'public.incidents' in the schema cache",
      }),
      false
    );
    assert.equal(
      isTransportOrNetworkError({
        code: '',
        message: 'TypeError: Network request failed',
      }),
      true
    );
    assert.equal(
      isTransportOrNetworkError(new TypeError('Failed to fetch')),
      true
    );
  });

  test('sanitizeCachedIncidents menghapus sisa mock lokal dan mempertahankan data bucket Supabase', () => {
    const cleaned = sanitizeCachedIncidents([
      {
        ...TEST_INCIDENTS[0],
        id: 'inc-001',
        photoUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5',
      },
      {
        ...TEST_INCIDENTS[0],
        id: 'uuid-valid-1',
        photoUrl:
          'https://sufgdgoiuibnnenvuhon.supabase.co/storage/v1/object/public/report-photos/u1/p1.jpg',
      },
    ]);

    assert.equal(cleaned.length, 1);
    assert.equal(cleaned[0].id, 'uuid-valid-1');
  });

  test('tema light/dark menyediakan warna garis poligon kontras tinggi & store menyimpan preferensi tema', async () => {
    const light = getThemeColors('light');
    const dark = getThemeColors('dark');

    assert.notEqual(light.background, dark.background);
    assert.notEqual(light.mapBoundaryStroke, '#0F172A');
    assert.notEqual(dark.mapBoundaryStroke, '#0F172A');

    let savedTheme: 'system' | 'light' | 'dark' = 'system';
    const store = createMamoriStore({
      fetchIncidents: async () => ({
        items: [],
        source: 'remote',
        isReachable: true,
      }),
      submitIncidentRemote: async () => ({ incidentId: null, syncedRemotely: false }),
      toggleUpvoteRemote: async () => null,
      saveCachedIncidents: async () => {},
      loadCachedUpvotes: async () => ({}),
      saveCachedUpvotes: async () => {},
      loadThemePreference: async () => savedTheme,
      saveThemePreference: async (pref) => {
        savedTheme = pref;
      },
      listLocalDrafts: async () => [],
      deleteLocalDraft: async () => {},
    });

    await store.getState().setThemePreference('dark');
    assert.equal(store.getState().themePreference, 'dark');
    assert.equal(savedTheme, 'dark');
  });
});
