import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistance,
  formatDistance,
  isValidCoordinates,
  isWithinRadius,
  isPointInsidePolygon,
  DUPLICATE_RADIUS_METERS,
} from '../lib/actions/geo.actions.ts';
import { UMM_CAMPUSES } from '../data/campusZones.ts';
import {
  DISTANCE_SCENARIOS,
  DUPLICATE_SCENARIOS,
  REAL_LOCATIONS,
} from '../data/locations.ts';

/**
 * =====================================================================
 * SKENARIO PENGUJIAN — KALKULASI SPASIAL HAVERSINE
 * =====================================================================
 * Semua skenario memakai koordinat nyata (lihat data/locations.ts).
 * Tujuan: memastikan jarak lurus & deteksi duplikat 25 m akurat
 * untuk kasus yang benar-benar terjadi di lapangan (PRD F-02, F-11).
 * =====================================================================
 */

// ---------------------------------------------------------------------
// SKENARIO 1: Jarak antar dua landmark nyata
// Contoh: pengguna di Monas ingin tahu jarak ke Bundaran HI.
// Ekspektasi: ±2,16 km (bukan 0, bukan puluhan km).
// ---------------------------------------------------------------------
describe('Jarak antar lokasi nyata', () => {
  for (const scenario of DISTANCE_SCENARIOS) {
    test(`Skenario: ${scenario.name}`, () => {
      const distance = calculateDistance(scenario.from, scenario.to);

      assert.ok(
        distance >= scenario.expectedMeters.min && distance <= scenario.expectedMeters.max,
        `Jarak ${distance.toFixed(1)} m di luar rentang ` +
          `${scenario.expectedMeters.min}–${scenario.expectedMeters.max} m. ` +
          `(${scenario.source})`
      );
    });
  }
});

// ---------------------------------------------------------------------
// SKENARIO 2: Deteksi duplikat radius 25 m (PRD F-11)
// Contoh: mahasiswa melapor lampu rusak; sistem cek apakah sudah ada
// insiden serupa dalam radius 25 m → tawarkan gabung (F-12).
// ---------------------------------------------------------------------
describe('Deteksi duplikat radius 25 m', () => {
  for (const scenario of DUPLICATE_SCENARIOS) {
    test(`Skenario: ${scenario.name}`, () => {
      const result = isWithinRadius(
        scenario.reference,
        scenario.candidate,
        scenario.radiusMeters
      );

      assert.equal(result, scenario.expectWithin, scenario.note);
    });
  }
});

// ---------------------------------------------------------------------
// SKENARIO 3: Kasus tepi & sifat matematis
// Memastikan rumus tidak menghasilkan nilai aneh (negatif/NaN) dan
// simetris (jarak A→B sama dengan B→A).
// ---------------------------------------------------------------------
describe('Kasus tepi & sifat rumus', () => {
  test('Skenario: titik identik menghasilkan jarak 0 m', () => {
    const distance = calculateDistance(
      REAL_LOCATIONS.monasJakarta,
      REAL_LOCATIONS.monasJakarta
    );
    assert.equal(Math.round(distance), 0);
  });

  test('Skenario: jarak simetris (A→B == B→A)', () => {
    const forward = calculateDistance(
      REAL_LOCATIONS.tuguYogyakarta,
      REAL_LOCATIONS.malioboro
    );
    const backward = calculateDistance(
      REAL_LOCATIONS.malioboro,
      REAL_LOCATIONS.tuguYogyakarta
    );
    assert.ok(Math.abs(forward - backward) < 0.001, 'Jarak harus simetris');
  });

  test('Skenario: jarak selalu non-negatif dan bukan NaN', () => {
    const distance = calculateDistance(
      REAL_LOCATIONS.monasJakarta,
      REAL_LOCATIONS.bundaranHI
    );
    assert.ok(Number.isFinite(distance) && distance >= 0);
  });
});

// ---------------------------------------------------------------------
// SKENARIO 4: Validasi Denah Poligon UMM Kampus III Malang & Radius 10 m
// ---------------------------------------------------------------------
describe('Geofence poligon denah UMM Kampus III (Tlogomas, Malang)', () => {
  const umm3 = UMM_CAMPUSES[0];
  const umm2 = UMM_CAMPUSES[1];
  const umm1 = UMM_CAMPUSES[2];

  test('Gedung GKB III, Perpustakaan Pusat, UMM Dome, dan Masjid AR Fachruddin berada di dalam denah UMM Kampus III', () => {
    assert.equal(
      isPointInsidePolygon({ latitude: -7.921182, longitude: 112.599301 }, umm3.boundary),
      true
    );
    assert.equal(
      isPointInsidePolygon({ latitude: -7.920614, longitude: 112.596931 }, umm3.boundary),
      true
    );
    assert.equal(
      isPointInsidePolygon({ latitude: -7.921255, longitude: 112.595863 }, umm3.boundary),
      true
    );
    assert.equal(
      isPointInsidePolygon({ latitude: -7.919634, longitude: 112.595556 }, umm3.boundary),
      true
    );
  });

  test('Titik di luar kampus (Hotel UMM Inn seberang jalan, Kampus II, dan Kampus I) ditolak oleh poligon Kampus III', () => {
    assert.equal(
      isPointInsidePolygon({ latitude: -7.920591, longitude: 112.593805 }, umm3.boundary),
      false
    );
    assert.equal(
      isPointInsidePolygon(umm2.center, umm3.boundary),
      false
    );
    assert.equal(
      isPointInsidePolygon(umm1.center, umm3.boundary),
      false
    );
    assert.equal(isPointInsidePolygon(umm2.center, umm2.boundary), true);
    assert.equal(isPointInsidePolygon(umm1.center, umm1.boundary), true);
  });

  test('Radius duplikat default kampus bernilai 10 meter dan akurat mendeteksi laporan satu koridor', () => {
    assert.equal(DUPLICATE_RADIUS_METERS, 10);
    // ±3 meter di GKB III -> duplikat
    assert.equal(
      isWithinRadius(
        { latitude: -7.921182, longitude: 112.599301 },
        { latitude: -7.921185, longitude: 112.599305 }
      ),
      true
    );
    // ±45 meter beda gedung -> bukan duplikat
    assert.equal(
      isWithinRadius(
        { latitude: -7.921182, longitude: 112.599301 },
        { latitude: -7.921582, longitude: 112.599301 }
      ),
      false
    );
  });
});

// ---------------------------------------------------------------------
// SKENARIO 5: Lintas Belahan Bumi, Antemeridian (±180°), & Antipodal
// ---------------------------------------------------------------------
describe('Koordinat lintas belahan bumi, antemeridian, & kutub', () => {
  const FIXTURE_CROSS_HEMISPHERE = {
    sydney: { latitude: -33.8688, longitude: 151.2093 },
    tokyo: { latitude: 35.6762, longitude: 139.6503 },
    london: { latitude: 51.5074, longitude: -0.1278 },
    newYork: { latitude: 40.7128, longitude: -74.006 },
    antemeridianWest: { latitude: 0, longitude: 179.9 },
    antemeridianEast: { latitude: 0, longitude: -179.9 },
    northPole: { latitude: 90, longitude: 0 },
    southPole: { latitude: -90, longitude: 0 },
  } as const;

  test('menghitung jarak akurat lintas ekuator (Sydney Selatan -> Tokyo Utara ~7.823 km)', () => {
    const dist = calculateDistance(
      FIXTURE_CROSS_HEMISPHERE.sydney,
      FIXTURE_CROSS_HEMISPHERE.tokyo
    );
    assert.ok(dist >= 7_800_000 && dist <= 7_850_000, `Jarak tak terduga: ${dist} m`);
  });

  test('menghitung jarak akurat dengan longitude negatif (London -> New York ~5.570 km)', () => {
    const dist = calculateDistance(
      FIXTURE_CROSS_HEMISPHERE.london,
      FIXTURE_CROSS_HEMISPHERE.newYork
    );
    assert.ok(dist >= 5_550_000 && dist <= 5_600_000, `Jarak tak terduga: ${dist} m`);
  });

  test('menghitung jarak pendek lintas antemeridian (179.9°E <-> 179.9°W ~22,2 km, bukan keliling bumi)', () => {
    const dist = calculateDistance(
      FIXTURE_CROSS_HEMISPHERE.antemeridianWest,
      FIXTURE_CROSS_HEMISPHERE.antemeridianEast
    );
    assert.ok(dist >= 22_000 && dist <= 22_500, `Jarak antemeridian tak terduga: ${dist} m`);
  });

  test('titik antipodal (Kutub Utara <-> Kutub Selatan) menghasilkan setengah keliling bumi tanpa NaN', () => {
    const dist = calculateDistance(
      FIXTURE_CROSS_HEMISPHERE.northPole,
      FIXTURE_CROSS_HEMISPHERE.southPole
    );
    assert.ok(Number.isFinite(dist), 'Harus finite');
    assert.ok(dist >= 20_000_000 && dist <= 20_030_000, `Jarak kutub tak terduga: ${dist} m`);
  });
});

// ---------------------------------------------------------------------
// SKENARIO 6: Validasi Input Tidak Valid & Edge Cases (NaN, Out-of-Range, Radius <= 0)
// ---------------------------------------------------------------------
describe('Edge cases & input tidak valid utilitas spasial', () => {
  const validPoint = { latitude: -7.921182, longitude: 112.599301 };

  test('isValidCoordinates menolak lat/lon di luar rentang, NaN, Infinity, dan null/undefined', () => {
    assert.equal(isValidCoordinates(validPoint), true);
    assert.equal(isValidCoordinates({ latitude: 90, longitude: -180 }), true);
    assert.equal(isValidCoordinates({ latitude: -90, longitude: 180 }), true);

    assert.equal(isValidCoordinates({ latitude: 90.001, longitude: 0 }), false);
    assert.equal(isValidCoordinates({ latitude: -91, longitude: 0 }), false);
    assert.equal(isValidCoordinates({ latitude: 0, longitude: 180.1 }), false);
    assert.equal(isValidCoordinates({ latitude: 0, longitude: -181 }), false);
    assert.equal(isValidCoordinates({ latitude: Number.NaN, longitude: 112 }), false);
    assert.equal(isValidCoordinates({ latitude: -7.9, longitude: Number.POSITIVE_INFINITY }), false);
    assert.equal(isValidCoordinates(null), false);
    assert.equal(isValidCoordinates(undefined), false);
  });

  test('calculateDistance mengembalikan NaN jika salah satu koordinat invalid', () => {
    assert.ok(
      Number.isNaN(
        calculateDistance(validPoint, { latitude: 95, longitude: 112.599301 })
      )
    );
    assert.ok(
      Number.isNaN(
        calculateDistance({ latitude: Number.NaN, longitude: 0 }, validPoint)
      )
    );
  });

  test('isWithinRadius menangani radius 0, negatif, NaN, dan koordinat invalid secara aman', () => {
    // Radius 0: hanya true untuk titik identik
    assert.equal(isWithinRadius(validPoint, validPoint, 0), true);
    assert.equal(
      isWithinRadius(validPoint, { latitude: -7.921282, longitude: 112.599301 }, 0),
      false
    );
    // Radius negatif atau NaN selalu false
    assert.equal(isWithinRadius(validPoint, validPoint, -5), false);
    assert.equal(isWithinRadius(validPoint, validPoint, Number.NaN), false);
    // Koordinat invalid selalu false
    assert.equal(
      isWithinRadius(validPoint, { latitude: 100, longitude: 200 }, 50),
      false
    );
  });

  test('isPointInsidePolygon menolak array kosong, <3 titik, titik invalid, atau vertex invalid', () => {
    assert.equal(isPointInsidePolygon(validPoint, []), false);
    assert.equal(
      isPointInsidePolygon(validPoint, [
        { latitude: -7.92, longitude: 112.59 },
        { latitude: -7.93, longitude: 112.6 },
      ]),
      false
    );
    assert.equal(
      isPointInsidePolygon({ latitude: Number.NaN, longitude: 112.59 }, UMM_CAMPUSES[0].boundary),
      false
    );
    assert.equal(
      isPointInsidePolygon(validPoint, [
        { latitude: -7.92, longitude: 112.59 },
        { latitude: -7.93, longitude: 112.6 },
        { latitude: 999, longitude: 112.61 },
      ]),
      false
    );
  });

  test('formatDistance memformat meter, kilometer, dan mengembalikan "-" untuk nilai invalid/negatif', () => {
    assert.equal(formatDistance(0), '0 m');
    assert.equal(formatDistance(8), '8 m');
    assert.equal(formatDistance(999), '999 m');
    assert.equal(formatDistance(1250), '1.3 km');
    assert.equal(formatDistance(-10), '-');
    assert.equal(formatDistance(Number.NaN), '-');
    assert.equal(formatDistance(Number.POSITIVE_INFINITY), '-');
    assert.equal(formatDistance(null), '-');
    assert.equal(formatDistance(undefined), '-');
  });
});
