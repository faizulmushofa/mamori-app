import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createLocationTrackingSession,
  type LocationTrackerState,
} from '../lib/actions/locationSession.actions.ts';
import {
  FEED_FLATLIST_PERF_CONFIG,
  REPORTS_FLATLIST_PERF_CONFIG,
  areIncidentFeedCardPropsEqual,
  quantizeCampusDistanceMeters,
} from '../lib/actions/performance.actions.ts';
import {
  createDuplicateCandidatePipeline,
  createIncidentSearchPipeline,
} from '../lib/actions/rxjs.actions.ts';
import type { IncidentItem } from '../lib/types/incident.types.ts';

interface MockCoords {
  latitude: number;
  longitude: number;
}

const SAMPLE_INCIDENT: IncidentItem = {
  id: 'inc-umm-gkb3-01',
  title: 'Lampu koridor GKB 3 lantai 2 padam',
  description: 'Koridor gelap saat kelas malam dan membahayakan tangga darurat.',
  category: 'listrik',
  severity: 'tinggi',
  status: 'terverifikasi',
  verifiedBy: 'resmi',
  locationLabel: 'GKB III UMM Kampus 3',
  campusId: 'umm-3',
  coordinates: { latitude: -7.9214, longitude: 112.5961 },
  reporterId: 'user-01',
  reporterName: 'Faizul Mushofa',
  createdAt: '2026-12-08T03:00:00.000Z',
  updatedAt: '2026-12-08T03:00:00.000Z',
  confirmationsCount: 12,
  commentsCount: 3,
  photoUrl: 'https://example.supabase.co/storage/v1/object/public/report-photos/1.jpg',
  evacuationBarrier: true,
};

describe('Zero Memory Leak — Sesi Pelacakan GPS Asinkron (createLocationTrackingSession)', () => {
  test('membersihkan watcher aktif saat dispose() dan memblokir emisi state setelah unmount', async () => {
    let removeCount = 0;
    const watcherHolder: { onUpdate?: (coords: MockCoords) => void } = {};
    let state: LocationTrackerState<MockCoords> = {
      coords: null,
      errorMsg: null,
      isLoading: true,
      permissionGranted: false,
    };

    const session = createLocationTrackingSession<MockCoords>(
      {
        requestPermission: async () => ({ status: 'granted', canAskAgain: true }),
        getCurrentCoords: async () => ({ latitude: -7.921, longitude: 112.596 }),
        watchCoords: async (_opts, onUpdate) => {
          watcherHolder.onUpdate = onUpdate;
          return {
            remove: () => {
              removeCount += 1;
            },
          };
        },
      },
      (patch) => {
        state = { ...state, ...patch };
      }
    );

    await session.start();
    assert.equal(state.permissionGranted, true);
    assert.equal(state.isLoading, false);
    assert.deepEqual(state.coords, { latitude: -7.921, longitude: 112.596 });

    watcherHolder.onUpdate?.({ latitude: -7.9215, longitude: 112.5965 });
    assert.deepEqual(state.coords, { latitude: -7.9215, longitude: 112.5965 });

    session.dispose();
    assert.equal(session.isDisposed(), true);
    assert.equal(removeCount, 1);

    // Emisi terlambat setelah unmount tidak boleh mengubah state
    watcherHolder.onUpdate?.({ latitude: 0, longitude: 0 });
    assert.deepEqual(state.coords, { latitude: -7.9215, longitude: 112.5965 });
  });

  test('mencegah kebocoran watcher GPS saat komponen unmount ketika watchCoords masih in-flight', async () => {
    let removeCount = 0;
    let resolveWatch!: (sub: { remove: () => void }) => void;
    const statePatches: Partial<LocationTrackerState<MockCoords>>[] = [];

    const session = createLocationTrackingSession<MockCoords>(
      {
        requestPermission: async () => ({ status: 'granted', canAskAgain: true }),
        getCurrentCoords: async () => ({ latitude: -7.921, longitude: 112.596 }),
        watchCoords: () =>
          new Promise((resolve) => {
            resolveWatch = resolve;
          }),
      },
      (patch) => {
        statePatches.push(patch);
      }
    );

    const startPromise = session.start();
    // Biarkan requestPermission & getCurrentCoords selesai, watchCoords masih menggantung
    await Promise.resolve();
    await Promise.resolve();

    // Komponen unmount sebelum watchCoords selesai di native layer
    session.dispose();
    const patchCountAtUnmount = statePatches.length;

    // Native watcher akhirnya resolve setelah unmount -> wajib langsung di-remove()!
    resolveWatch({
      remove: () => {
        removeCount += 1;
      },
    });
    await startPromise;

    assert.equal(removeCount, 1);
    assert.equal(statePatches.length, patchCountAtUnmount);
  });

  test('refresh cepat beruntun membersihkan watcher lama dan membatalkan watcher usang yang in-flight', async () => {
    const removedLabels: string[] = [];
    let resolveFirstWatch!: (sub: { remove: () => void }) => void;
    let callIndex = 0;

    const session = createLocationTrackingSession<MockCoords>(
      {
        requestPermission: async () => ({ status: 'granted', canAskAgain: true }),
        getCurrentCoords: async () => ({ latitude: -7.921, longitude: 112.596 }),
        watchCoords: () => {
          callIndex += 1;
          if (callIndex === 1) {
            return new Promise((resolve) => {
              resolveFirstWatch = resolve;
            });
          }
          return Promise.resolve({
            remove: () => removedLabels.push('second'),
          });
        },
      },
      () => {}
    );

    const firstStart = session.start();
    await Promise.resolve();
    await Promise.resolve();

    // Panggilan refresh kedua menyalip panggilan pertama
    await session.start();

    // Saat watcher pertama selesai belakangan, ia wajib langsung dibuang
    resolveFirstWatch({
      remove: () => removedLabels.push('first-stale'),
    });
    await firstStart;

    assert.deepEqual(removedLabels, ['first-stale']);

    // Saat sesi di-dispose, watcher kedua yang aktif juga dibersihkan
    session.dispose();
    assert.deepEqual(removedLabels, ['first-stale', 'second']);
  });

  test('menangani penolakan izin JIT dan kegagalan hardware GPS secara eksplisit', async () => {
    let state: LocationTrackerState<MockCoords> = {
      coords: null,
      errorMsg: null,
      isLoading: true,
      permissionGranted: false,
    };

    const deniedSession = createLocationTrackingSession<MockCoords>(
      {
        requestPermission: async () => ({ status: 'denied', canAskAgain: false }),
        getCurrentCoords: async () => ({ latitude: 0, longitude: 0 }),
        watchCoords: async () => ({ remove: () => {} }),
      },
      (patch) => {
        state = { ...state, ...patch };
      }
    );

    await deniedSession.start();
    assert.equal(state.permissionGranted, false);
    assert.equal(state.isLoading, false);
    assert.equal(state.errorMsg, 'Izin akses lokasi ditolak');

    const errorSession = createLocationTrackingSession<MockCoords>(
      {
        requestPermission: async () => ({ status: 'granted', canAskAgain: true }),
        getCurrentCoords: async () => {
          throw new Error('Sensor lokasi tidak merespons');
        },
        watchCoords: async () => ({ remove: () => {} }),
      },
      (patch) => {
        state = { ...state, ...patch };
      }
    );

    await errorSession.start();
    assert.equal(state.isLoading, false);
    assert.equal(state.errorMsg, 'Sensor lokasi tidak merespons');
  });
});

describe('Zero Memory Leak — Pembersihan Stream RxJS setelah dispose()', () => {
  test('pipeline pencarian dan deteksi duplikat berhenti memancarkan event setelah dispose()', async () => {
    const searchPipeline = createIncidentSearchPipeline({ debounceMs: 10 });
    const dupPipeline = createDuplicateCandidatePipeline({ debounceMs: 10 });

    let searchEmissions = 0;
    let dupEmissions = 0;

    const s1 = searchPipeline.results$.subscribe(() => {
      searchEmissions += 1;
    });
    const s2 = dupPipeline.duplicateCandidate$.subscribe(() => {
      dupEmissions += 1;
    });

    searchPipeline.setIncidents([SAMPLE_INCIDENT]);
    dupPipeline.setIncidents([SAMPLE_INCIDENT]);
    await new Promise((r) => setTimeout(r, 25));

    const emissionsBeforeDispose = searchEmissions;
    const dupBeforeDispose = dupEmissions;

    s1.unsubscribe();
    s2.unsubscribe();
    searchPipeline.dispose();
    dupPipeline.dispose();

    // Dorong mutasi setelah dispose -> tidak boleh ada emisi baru atau crash
    searchPipeline.setQuery('koridor');
    searchPipeline.setCategory('listrik');
    dupPipeline.setTitle('Lampu koridor');
    dupPipeline.setCoords(SAMPLE_INCIDENT.coordinates);
    await new Promise((r) => setTimeout(r, 30));

    assert.equal(searchEmissions, emissionsBeforeDispose);
    assert.equal(dupEmissions, dupBeforeDispose);
  });
});

describe('16-Millisecond Mandate (60 FPS) — Kuantisasi GPS & Komparator React.memo', () => {
  test('quantizeCampusDistanceMeters meredam jitter sub-meter GPS dan menyaring luar kampus', () => {
    assert.equal(quantizeCampusDistanceMeters(142.14), 142);
    assert.equal(quantizeCampusDistanceMeters(142.49), 142);
    assert.equal(quantizeCampusDistanceMeters(142.51), 143);
    assert.equal(quantizeCampusDistanceMeters(2000), 2000);
    assert.equal(quantizeCampusDistanceMeters(2000.4), null);
    assert.equal(quantizeCampusDistanceMeters(-5), null);
    assert.equal(quantizeCampusDistanceMeters(Number.NaN), null);
    assert.equal(quantizeCampusDistanceMeters(null), null);
  });

  test('areIncidentFeedCardPropsEqual mencegah re-render kartu lain saat 1 kartu di-upvote', () => {
    const noopUpvote = () => {};
    const noopMap = () => {};
    const noopDetail = () => {};

    const baseProps = {
      incident: SAMPLE_INCIDENT,
      distanceMeters: 142,
      hasUpvoted: false,
      isHighlighted: false,
      onUpvote: noopUpvote,
      onOpenMap: noopMap,
      onPressDetails: noopDetail,
    };

    // Objek insiden hasil kloning dari store dengan isi identik wajib dianggap sama (skip render)
    const clonedUnchangedProps = {
      ...baseProps,
      incident: {
        ...SAMPLE_INCIDENT,
        coordinates: { ...SAMPLE_INCIDENT.coordinates },
      },
    };
    assert.equal(areIncidentFeedCardPropsEqual(baseProps, clonedUnchangedProps), true);

    // Kartu yang diklik upvote wajib di-render ulang
    const upvotedProps = {
      ...baseProps,
      hasUpvoted: true,
      incident: {
        ...SAMPLE_INCIDENT,
        confirmationsCount: SAMPLE_INCIDENT.confirmationsCount + 1,
      },
    };
    assert.equal(areIncidentFeedCardPropsEqual(baseProps, upvotedProps), false);

    // Perubahan sorotan navigasi peta -> feed wajib memicu render ulang
    assert.equal(
      areIncidentFeedCardPropsEqual(baseProps, { ...baseProps, isHighlighted: true }),
      false
    );
  });

  test('konfigurasi batching FlatList menjaga ukuran batch render dalam batas anggaran frame 16.6ms', () => {
    assert.ok(FEED_FLATLIST_PERF_CONFIG.initialNumToRender <= 6);
    assert.ok(FEED_FLATLIST_PERF_CONFIG.maxToRenderPerBatch <= 6);
    assert.ok(FEED_FLATLIST_PERF_CONFIG.windowSize <= 5);
    assert.ok(REPORTS_FLATLIST_PERF_CONFIG.maxToRenderPerBatch <= 8);
    assert.ok(REPORTS_FLATLIST_PERF_CONFIG.windowSize <= 5);
  });
});
