import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createIncidentSearchPipeline,
  createDuplicateCandidatePipeline,
} from '../lib/actions/rxjs.actions.ts';
import type { IncidentItem } from '../lib/types/incident.types.ts';

const SAMPLE_INCIDENTS: IncidentItem[] = [
  {
    id: 'test-gkb3',
    campusId: 'umm-3',
    title: 'Lampu Tangga Darurat GKB III Mati Total',
    description: 'Penerangan sisi timur GKB III padam.',
    category: 'bencana',
    severity: 'tinggi',
    status: 'terverifikasi',
    locationLabel: 'GKB III (Teknik) • UMM Kampus 3',
    coordinates: { latitude: -7.921182, longitude: 112.599301 },
    reporterName: 'Rani Pratama',
    createdAt: '2026-12-07T01:00:00Z',
    updatedAt: '2026-12-07T01:30:00Z',
    evacuationBarrier: true,
    confirmationsCount: 14,
  },
  {
    id: 'test-perpus',
    campusId: 'umm-3',
    title: 'Saluran Drainase Depan Perpustakaan Pusat Meluap',
    description: 'Air menggenang saat hujan deras.',
    category: 'drainase',
    severity: 'tinggi',
    status: 'dikerjakan',
    locationLabel: 'Perpustakaan Pusat • UMM Kampus 3',
    coordinates: { latitude: -7.920614, longitude: 112.596931 },
    reporterName: 'Ahmad Fauzi',
    createdAt: '2026-12-07T00:00:00Z',
    updatedAt: '2026-12-07T00:30:00Z',
    evacuationBarrier: true,
    confirmationsCount: 19,
  },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('RxJS Search Pipeline (debounceTime, distinctUntilChanged, switchMap)', () => {
  test('meredam ketikan cepat (debounceTime) dan menyaring laporan GKB III', async () => {
    const pipeline = createIncidentSearchPipeline({ debounceMs: 40 });
    const emissions: number[] = [];

    pipeline.setIncidents(SAMPLE_INCIDENTS);

    const sub = pipeline.results$.subscribe((items) => {
      emissions.push(items.length);
    });

    await wait(55);
    const baselineCount = emissions.length;

    // Simulasi ketikan beruntun cepat: hanya kata terakhir ("gkb iii") yang boleh diproses
    pipeline.setQuery('g');
    pipeline.setQuery('gk');
    pipeline.setQuery('gkb');
    pipeline.setQuery('gkb iii');

    await wait(70);

    // Query kembar berturut-turut harus diabaikan oleh distinctUntilChanged
    pipeline.setQuery('GKB III  ');
    await wait(60);

    assert.equal(
      emissions.length,
      baselineCount + 1,
      'Ketikan cepat + duplikat kapital/spasi hanya memicu 1 emisi hasil baru'
    );
    assert.equal(emissions[emissions.length - 1], 1);

    sub.unsubscribe();
    pipeline.dispose();
  });

  test('switchMap membatalkan pencarian asinkron lama yang lambat (anti race-condition)', async () => {
    const pipeline = createIncidentSearchPipeline({
      debounceMs: 20,
      asyncSearcher: async (query, snapshot) => {
        if (query === 'lambat') {
          await wait(90);
          return snapshot.filter((i) => i.id === 'test-perpus');
        }
        await wait(15);
        return snapshot.filter((i) => i.id === 'test-gkb3');
      },
    });

    pipeline.setIncidents(SAMPLE_INCIDENTS);

    let latestIds: string[] = [];
    const sub = pipeline.results$.subscribe((list) => {
      latestIds = list.map((i) => i.id);
    });

    await wait(30);

    // Kirim query pertama yang lambat, lalu sebelum selesai timpa dengan query cepat
    pipeline.setQuery('lambat');
    await wait(30);
    pipeline.setQuery('cepat');

    // Tunggu melebihi durasi query lambat untuk memastikan hasilnya tidak menimpa query baru
    await wait(120);

    assert.deepEqual(latestIds, ['test-gkb3']);

    sub.unsubscribe();
    pipeline.dispose();
  });

  test('mendukung pengurutan most_confirmed & filter urgensi / jalur evakuasi', async () => {
    const pipeline = createIncidentSearchPipeline({ debounceMs: 10 });
    pipeline.setIncidents(SAMPLE_INCIDENTS);

    let latest: IncidentItem[] = [];
    const sub = pipeline.results$.subscribe((list) => {
      latest = list;
    });

    await wait(25);

    pipeline.setSortOption('most_confirmed');
    await wait(15);
    assert.equal(latest[0]?.id, 'test-perpus');

    pipeline.setSeverityFilter('tinggi');
    pipeline.setOnlyEvacuation(true);
    await wait(15);
    assert.equal(latest.length, 2);

    pipeline.setStatusFilter('resolved');
    await wait(15);
    assert.equal(latest.length, 0);

    sub.unsubscribe();
    pipeline.dispose();
  });
});

describe('RxJS Duplicate Candidate Pipeline (Radius 10m Kampus)', () => {
  test('mendeteksi kandidat duplikat aktif dalam radius <= 10m di GKB III UMM', async () => {
    const pipeline = createDuplicateCandidatePipeline({
      debounceMs: 25,
      radiusMeters: 10,
    });

    let detectedId: string | null = null;
    const sub = pipeline.duplicateCandidate$.subscribe((cand) => {
      detectedId = cand?.id ?? null;
    });

    pipeline.setIncidents(SAMPLE_INCIDENTS);
    pipeline.setCategory('bencana');
    pipeline.setCoords({ latitude: -7.921185, longitude: 112.599305 }); // ~1m dari titik GKB III
    pipeline.setTitle('Lampu tangga mati');

    await wait(50);
    assert.equal(detectedId, 'test-gkb3');

    // Pindah titik ke luar radius 10m -> tidak lagi dianggap duplikat
    pipeline.setCoords({ latitude: -7.920614, longitude: 112.596931 });
    await wait(40);
    assert.equal(detectedId, null);

    sub.unsubscribe();
    pipeline.dispose();
  });
});
