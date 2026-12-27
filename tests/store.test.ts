import { beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createMamoriStore } from '../stores/createMamoriStore.ts';
import { DEFAULT_CAMPUS, UMM_CAMPUSES } from '../data/campusZones.ts';
import {
  mapFeedViewRowToIncident,
  isTransportOrNetworkError,
} from '../lib/actions/incident.actions.ts';
import { sanitizeCachedIncidents } from '../lib/actions/cache.actions.ts';
import {
  formatClockTime,
  formatDateWithClock,
  formatFeedTimestamp,
} from '../lib/constants/incident.constants.ts';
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

describe('Zustand Store — Isolasi State Awal, Loading, Selector, & Error Handling', () => {
  let ctx: ReturnType<typeof createTestStore>;

  // Reset instance store baru sebelum setiap test agar 100% terisolasi.
  beforeEach(() => {
    ctx = createTestStore();
  });

  test('state awal bersih dan deterministik sebelum hydrate', () => {
    const state = ctx.store.getState();
    assert.deepEqual(state.incidents, []);
    assert.deepEqual(state.upvotedIds, {});
    assert.deepEqual(state.resolvedVotedIds, {});
    assert.equal(state.activeCampus.id, DEFAULT_CAMPUS.id);
    assert.equal(state.isLoadingFeed, false);
    assert.equal(state.isRefreshing, false);
    assert.equal(state.isOnline, true);
    assert.equal(state.simulateOffline, false);
    assert.equal(state.syncBanner.status, 'idle');
    assert.equal(state.themePreference, 'system');
  });

  test('hydrateStore & refreshIncidents mengelola loading state (true -> false) dan selector kampus', async () => {
    const loadingHistory: boolean[] = [];
    const refreshingHistory: boolean[] = [];

    const unsubLoad = ctx.store.subscribe((s) => {
      if (loadingHistory[loadingHistory.length - 1] !== s.isLoadingFeed) {
        loadingHistory.push(s.isLoadingFeed);
      }
    });
    await ctx.store.getState().hydrateStore();
    unsubLoad();

    const unsubRefresh = ctx.store.subscribe((s) => {
      if (refreshingHistory[refreshingHistory.length - 1] !== s.isRefreshing) {
        refreshingHistory.push(s.isRefreshing);
      }
    });
    await ctx.store.getState().refreshIncidents();
    unsubRefresh();

    assert.deepEqual(loadingHistory, [true, false]);
    assert.deepEqual(refreshingHistory, [true, false]);
    assert.equal(ctx.store.getState().incidents.length, 1);

    // Selector & derived state: ganti kampus aktif & hitung insiden per kampus
    ctx.store.getState().setActiveCampus(UMM_CAMPUSES[1]);
    const state = ctx.store.getState();
    assert.equal(state.activeCampus.id, 'umm-2');
    const inActiveCampus = state.incidents.filter(
      (i) => (i.campusId ?? 'umm-3') === state.activeCampus.id
    );
    assert.equal(inActiveCampus.length, 0);
  });

  test('addOrPublishIncident menambahkan laporan baru di awal list dan removeOfflineDraft menghapus draf', async () => {
    const draft: ReportDraft = {
      id: 'draft-del-1',
      reportId: 'rep-del-1',
      createdAt: '2026-12-20T01:00:00Z',
      updatedAt: '2026-12-20T01:00:00Z',
      coords: { latitude: -7.921182, longitude: 112.599301 },
      capturedAt: '2026-12-20T01:00:00Z',
      category: 'fasilitas',
      description: 'Pintu Kelas Rusak',
      severity: 'sedang',
      photo: { id: 'p1', fileName: 'p1.jpg', mimeType: 'image/jpeg', bytes: 1024 },
      upload: {
        provider: 'tus',
        status: 'pending',
        objectPath: 'u1/d1.jpg',
        uploadUrl: null,
        bytesUploaded: 0,
        totalBytes: 1024,
        updatedAt: '2026-12-20T01:00:00Z',
        error: null,
      },
    };
    const isolated = createTestStore([draft]);
    await isolated.store.getState().reloadDrafts();
    assert.equal(isolated.store.getState().drafts.length, 1);

    await isolated.store.getState().removeOfflineDraft('draft-del-1');
    assert.equal(isolated.store.getState().drafts.length, 0);
    assert.equal(isolated.getStoredDrafts().length, 0);

    const published = await isolated.store.getState().addOrPublishIncident({
      title: 'Kran Masjid Bocor',
      description: 'Air mengalir terus di area wudhu.',
      category: 'drainase',
      severity: 'sedang',
      coordinates: { latitude: -7.919634, longitude: 112.595556 },
      campusId: 'umm-3',
      reporterName: 'Ahmad Faizul',
    });

    assert.equal(published.syncedRemotely, true);
    assert.equal(isolated.store.getState().incidents[0].title, 'Kran Masjid Bocor');
  });

  test('penanganan error: fetchIncidents gagal mereset loading state dan syncPendingDrafts mempertahankan draf saat gagal', async () => {
    const failingDraft: ReportDraft = {
      id: 'draft-fail-1',
      reportId: 'rep-fail-1',
      createdAt: '2026-12-20T02:00:00Z',
      updatedAt: '2026-12-20T02:00:00Z',
      coords: { latitude: -7.921182, longitude: 112.599301 },
      capturedAt: '2026-12-20T02:00:00Z',
      category: 'listrik',
      description: 'Stopkontak Rusak\nBerbahaya saat hujan',
      severity: 'tinggi',
      photo: { id: 'p2', fileName: 'p2.jpg', mimeType: 'image/jpeg', bytes: 2048 },
      upload: {
        provider: 'tus',
        status: 'pending',
        objectPath: 'u1/d2.jpg',
        uploadUrl: null,
        bytesUploaded: 0,
        totalBytes: 2048,
        updatedAt: '2026-12-20T02:00:00Z',
        error: null,
      },
    };
    let drafts = [failingDraft];
    let shouldFailFetch = true;

    const failingStore = createMamoriStore({
      fetchIncidents: async () => {
        if (shouldFailFetch) {
          throw new Error('Network down');
        }
        return { items: [], source: 'remote', isReachable: true };
      },
      submitIncidentRemote: async () => {
        throw new Error('Upload gagal');
      },
      toggleUpvoteRemote: async () => null,
      saveCachedIncidents: async () => {},
      loadCachedUpvotes: async () => ({}),
      saveCachedUpvotes: async () => {},
      listLocalDrafts: async () => [...drafts],
      deleteLocalDraft: async (id) => {
        drafts = drafts.filter((d) => d.id !== id);
      },
    });

    await failingStore.getState().hydrateStore();
    assert.equal(failingStore.getState().isLoadingFeed, false);

    await failingStore.getState().refreshIncidents();
    assert.equal(failingStore.getState().isRefreshing, false);
    assert.equal(failingStore.getState().dataSource, 'offline-cache');

    // Kembali online lalu sync gagal -> draf lokal tidak boleh hilang & banner jadi error
    shouldFailFetch = false;
    await failingStore.getState().setConnectivity(true, { canAutoSync: false });
    const syncedCount = await failingStore.getState().syncPendingDrafts();
    assert.equal(syncedCount, 0);
    assert.equal(drafts.length, 1, 'Draf gagal harus tetap aman di penyimpanan lokal');
    assert.equal(failingStore.getState().syncBanner.status, 'error');
  });

  test('race condition Realtime vs addOrPublishIncident: tidak menggandakan ID dan menjaga photoUrl', async () => {
    const sharedId = '62dc112b-69c1-40f8-a920-4bd5cf238cbe';
    const uploadedUrl =
      'https://viesbmmopcklktudouuk.supabase.co/storage/v1/object/public/report-photos/u1/a953.jpg';
    let remoteRows: IncidentItem[] = [];

    const raceStore = createMamoriStore({
      fetchIncidents: async () => ({
        items: remoteRows,
        source: 'remote',
        isReachable: true,
      }),
      submitIncidentRemote: async (payload) => {
        // Simulasi sinyal Realtime INSERT masuk sebelum confirm_photo_upload selesai
        remoteRows = [
          {
            id: sharedId,
            campusId: 'umm-3',
            title: payload.title,
            description: payload.description,
            category: payload.category,
            severity: payload.severity,
            status: 'dilaporkan',
            coordinates: payload.coordinates,
            locationLabel: payload.locationLabel,
            photoUrl: undefined,
            reporterName: 'Tester3',
            createdAt: '2026-12-23T09:55:27Z',
            updatedAt: '2026-12-23T09:55:27Z',
            confirmationsCount: 1,
            commentsCount: 0,
          },
        ];
        await raceStore.getState().refreshIncidents();

        return {
          incidentId: sharedId,
          photoUrl: uploadedUrl,
          photoUrls: [uploadedUrl],
          syncedRemotely: true,
        };
      },
      toggleUpvoteRemote: async () => null,
      saveCachedIncidents: async () => {},
      loadCachedUpvotes: async () => ({}),
      saveCachedUpvotes: async () => {},
      listLocalDrafts: async () => [],
      deleteLocalDraft: async () => {},
    });

    await raceStore.getState().addOrPublishIncident({
      title: 'Lampu di bawah tangga Kantek',
      description: 'Lampu tidak menyala',
      category: 'listrik',
      severity: 'rendah',
      coordinates: { latitude: -7.9211154, longitude: 112.5992504 },
      campusId: 'umm-3',
      photoUrl: 'file:///cache/Camera/test.jpg',
      reporterName: 'Tester3',
    });

    const afterPublish = raceStore.getState().incidents;
    assert.equal(afterPublish.length, 1, 'ID laporan tidak boleh duplikat di store');
    assert.equal(afterPublish[0].id, sharedId);
    assert.equal(afterPublish[0].photoUrl, uploadedUrl);
    assert.equal(afterPublish[0].photos?.length, 1);

    // Jika refresh in-flight lama baru selesai tanpa photoUrl, photoUrl valid tidak boleh hilang
    await raceStore.getState().refreshIncidents();
    assert.equal(raceStore.getState().incidents.length, 1);
    assert.equal(raceStore.getState().incidents[0].photoUrl, uploadedUrl);
  });

  test('pelapor sendiri tidak bisa menambah dukungan still_there di atas 1, pengguna lain bisa', async () => {
    let remoteCalls = 0;
    const reporterId = 'user-pelapor-1';
    const otherUserId = 'user-warga-2';
    const incId = 'inc-self-upvote-1';

    const store = createMamoriStore({
      fetchIncidents: async () => ({
        items: [
          {
            ...TEST_INCIDENTS[0],
            id: incId,
            reporterId,
            confirmationsCount: 1,
          },
        ],
        source: 'remote',
        isReachable: true,
      }),
      submitIncidentRemote: async () => ({
        incidentId: incId,
        photoUrl: null,
        syncedRemotely: true,
      }),
      toggleUpvoteRemote: async () => {
        remoteCalls += 1;
        return {
          upvoted: true,
          confirmationsCount: 2,
          resolveVotesCount: 0,
          status: 'dilaporkan',
        };
      },
      saveCachedIncidents: async () => {},
      loadCachedUpvotes: async () => ({}),
      saveCachedUpvotes: async () => {},
      listLocalDrafts: async () => [],
      deleteLocalDraft: async () => {},
    });

    await store.getState().hydrateStore();

    // Pelapor klik dukungan pada laporannya sendiri -> ditolak (tetap 1, 0 remote call)
    await store.getState().toggleUpvote(incId, 'still_there', reporterId);
    assert.equal(store.getState().incidents[0].confirmationsCount, 1);
    assert.equal(remoteCalls, 0);

    // Warga lain klik dukungan -> naik ke 2
    await store.getState().toggleUpvote(incId, 'still_there', otherUserId);
    assert.equal(store.getState().incidents[0].confirmationsCount, 2);
    assert.equal(remoteCalls, 1);
  });

  test('format jam unggah menampilkan HH:mm deterministik pada Feed dan Aktivitas', () => {
    const sample = new Date(2026, 11, 23, 17, 8, 0); // 23 Des 2026 17:08 waktu lokal
    const iso = sample.toISOString();
    assert.equal(formatClockTime(iso), '17:08');
    assert.equal(formatDateWithClock(iso), '23 Des 2026 · 17:08');

    const fiveMinLater = sample.getTime() + 5 * 60 * 1000;
    const feedTs = formatFeedTimestamp(iso, fiveMinLater);
    assert.equal(feedTs.shortClock, '17:08');
    assert.equal(feedTs.fullLabel, 'Hari ini, 17:08 · 5 mnt lalu');
  });

  test('pergantian akun menyinkronkan suara per user dan merekonsiliasi remote.upvoted', async () => {
    const incId = '713f8ff3-c5a2-4f36-a990-8761836f4ce2';
    const userA = 'user-tester3';
    const userB = 'user-mahasiswa';

    const store = createMamoriStore({
      fetchIncidents: async () => ({
        items: [
          {
            ...TEST_INCIDENTS[0],
            id: incId,
            reporterId: userA,
            confirmationsCount: 1,
          },
        ],
        source: 'remote',
        isReachable: true,
      }),
      submitIncidentRemote: async () => ({
        incidentId: incId,
        photoUrl: null,
        syncedRemotely: true,
      }),
      toggleUpvoteRemote: async () => ({
        upvoted: true,
        confirmationsCount: 2,
        resolveVotesCount: 0,
        status: 'dilaporkan',
      }),
      fetchUserVotes: async (
        uid
      ): Promise<{
        upvotedIds: Record<string, boolean>;
        resolvedVotedIds: Record<string, boolean>;
      }> => {
        if (uid === userB) {
          return { upvotedIds: {}, resolvedVotedIds: {} };
        }
        return { upvotedIds: { [incId]: true }, resolvedVotedIds: {} };
      },
      saveCachedIncidents: async () => {},
      // Simulasi sisa cache lama dari akun sebelumnya di perangkat yang sama
      loadCachedUpvotes: async () => ({ [incId]: true }),
      saveCachedUpvotes: async () => {},
      listLocalDrafts: async () => [],
      deleteLocalDraft: async () => {},
    });

    await store.getState().hydrateStore();
    assert.equal(Boolean(store.getState().upvotedIds[incId]), true);

    // Ganti ke akun lain (userB) -> cache suara userA wajib dibersihkan
    await store.getState().syncUserVotes(userB);
    assert.equal(Boolean(store.getState().upvotedIds[incId]), false);

    // userB klik dukungan -> confirmationsCount naik ke 2 dan upvotedIds selaras remote.upvoted (true)
    await store.getState().toggleUpvote(incId, 'still_there', userB);
    assert.equal(store.getState().incidents[0].confirmationsCount, 2);
    assert.equal(Boolean(store.getState().upvotedIds[incId]), true);

    // Logout -> state suara kembali kosong
    await store.getState().syncUserVotes(null);
    assert.equal(Object.keys(store.getState().upvotedIds).length, 0);
  });
});
