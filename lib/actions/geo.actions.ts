import type { Coordinates } from '../types/geo.types';

const EARTH_RADIUS_METERS = 6371000;

/**
 * Radius standar deteksi laporan duplikat di dalam area gedung kampus (10 meter).
 * Ideal untuk skala koridor/gedung kampus tanpa tertukar dengan gedung sebelah,
 * namun tetap toleran terhadap akurasi GPS smartphone (±5–8 m).
 */
export const DUPLICATE_RADIUS_METERS = 10;

/**
 * Menghitung jarak lurus dua koordinat (meter) menggunakan rumus Haversine.
 */
export function calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
  const toRad = (value: number): number => (value * Math.PI) / 180;

  const dLat = toRad(coord2.latitude - coord1.latitude);
  const dLon = toRad(coord2.longitude - coord1.longitude);
  const lat1 = toRad(coord1.latitude);
  const lat2 = toRad(coord2.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);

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
  if (distanceInMeters == null || isNaN(distanceInMeters)) {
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
 */
export function isWithinRadius(
  coord1: Coordinates,
  coord2: Coordinates,
  radiusInMeters: number = DUPLICATE_RADIUS_METERS
): boolean {
  return calculateDistance(coord1, coord2) <= radiusInMeters;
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
  if (polygon.length < 3) return false;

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
