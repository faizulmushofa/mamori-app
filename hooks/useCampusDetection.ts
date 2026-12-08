import { useMemo } from 'react';
import { DEFAULT_CAMPUS, UMM_CAMPUSES } from '../data/campusZones';
import { isPointInsidePolygon } from '../lib/actions/geo.actions';
import type { Coordinates } from '../lib/types/geo.types';
import type { CampusZone } from '../lib/types/map.types';

export interface CampusDetectionResult {
  /** Koordinat efektif (GPS asli atau titik simulasi kampus). */
  effectiveCoords: Coordinates | null;
  /** Kampus UMM yang memuat koordinat efektif, `null` jika di luar denah. */
  detectedCampus: CampusZone | null;
  /** True bila koordinat berasal dari titik simulasi, bukan GPS perangkat. */
  isSimulated: boolean;
}

/**
 * Menentukan kampus UMM dari koordinat GPS, dengan opsi titik simulasi
 * (`demoAnchor`) untuk pengujian di luar area kampus.
 */
export function useCampusDetection(
  coords: Coordinates | null | undefined,
  useCampusSimulation: boolean
): CampusDetectionResult {
  const effectiveCoords = useMemo<Coordinates | null>(() => {
    if (useCampusSimulation) return DEFAULT_CAMPUS.demoAnchor;
    if (!coords) return null;
    return { latitude: coords.latitude, longitude: coords.longitude };
  }, [coords, useCampusSimulation]);

  const detectedCampus = useMemo<CampusZone | null>(() => {
    if (!effectiveCoords) return null;
    return (
      UMM_CAMPUSES.find((campus) =>
        isPointInsidePolygon(effectiveCoords, campus.boundary)
      ) ?? null
    );
  }, [effectiveCoords]);

  return { effectiveCoords, detectedCampus, isSimulated: useCampusSimulation };
}
