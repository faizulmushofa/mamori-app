import type { Coordinates } from '../types/geo.types';

const EARTH_RADIUS_METERS = 6371000;

/**
 * Radius standar deteksi laporan duplikat di dalam area gedung kampus (10 meter).
 * Ideal untuk skala koridor/gedung kampus tanpa tertukar dengan gedung sebelah,
 * namun tetap toleran terhadap akurasi GPS smartphone (±5–8 m).
 */
export const DUPLICATE_RADIUS_METERS = 10;

/**
 * Memvalidasi apakah pasangan koordinat berada dalam rentang geografis WGS84
 * yang sah: latitude [-90, 90] dan longitude [-180, 180], serta bukan NaN/Infinity.
 */
export function isValidCoordinates(
  coord: Coordinates | null | undefined
): coord is Coordinates {
  if (!coord) return false;
  const { latitude, longitude } = coord;
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * Menghitung jarak lurus dua koordinat (meter) menggunakan rumus Haversine.
 * Mengembalikan `NaN` bila salah satu koordinat tidak valid.
 */
export function calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
  if (!isValidCoordinates(coord1) || !isValidCoordinates(coord2)) {
    return NaN;
  }

  const toRad = (value: number): number => (value * Math.PI) / 180;

  const dLat = toRad(coord2.latitude - coord1.latitude);
  const dLon = toRad(coord2.longitude - coord1.longitude);
  const lat1 = toRad(coord1.latitude);
  const lat2 = toRad(coord2.latitude);

  const rawA =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  // Clamp ke [0, 1] agar titik antipodal tidak menghasilkan NaN akibat galat floating-point.
  const a = Math.min(1, Math.max(0, rawA));

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(EARTH_RADIUS_METERS * c);
}

/** Alias untuk calculateDistance */
export const calculateHaversineDistance = calculateDistance;

/**
 * Memformat jarak dalam meter menjadi string yang ramah pengguna.
 * Contoh: 8 -> "8 m", 1250 -> "1.3 km"
 */
export function formatDistance(distanceInMeters: number | null | undefined): string {
  if (
    distanceInMeters == null ||
    !Number.isFinite(distanceInMeters) ||
    distanceInMeters < 0
  ) {
    return '-';
  }
  if (distanceInMeters < 1000) {
    return `${distanceInMeters} m`;
  }
  return `${(distanceInMeters / 1000).toFixed(1)} km`;
}

/**
 * Memeriksa apakah dua koordinat berada dalam radius tertentu
 * (default `DUPLICATE_RADIUS_METERS` = 10 m untuk skala gedung kampus).
 * Mengembalikan `false` untuk radius negatif/NaN atau koordinat tidak valid.
 */
export function isWithinRadius(
  coord1: Coordinates,
  coord2: Coordinates,
  radiusInMeters: number = DUPLICATE_RADIUS_METERS
): boolean {
  if (!Number.isFinite(radiusInMeters) || radiusInMeters < 0) {
    return false;
  }
  const distance = calculateDistance(coord1, coord2);
  if (!Number.isFinite(distance)) {
    return false;
  }
  return distance <= radiusInMeters;
}

/** Alias untuk isWithinRadius */
export const isDuplicateCandidate = isWithinRadius;

/**
 * Mengecek apakah titik koordinat GPS berada di dalam poligon batas denah kampus
 * menggunakan algoritma Ray-Casting (memenuhi PRD F-08: validasi area kampus).
 */
export function isPointInsidePolygon(
  point: Coordinates,
  polygon: Coordinates[]
): boolean {
  if (!isValidCoordinates(point) || !Array.isArray(polygon) || polygon.length < 3) {
    return false;
  }
  if (!polygon.every(isValidCoordinates)) {
    return false;
  }

  let inside = false;
  const x = point.longitude;
  const y = point.latitude;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].longitude;
    const yi = polygon[i].latitude;
    const xj = polygon[j].longitude;
    const yj = polygon[j].latitude;

    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi + Number.EPSILON) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
}
