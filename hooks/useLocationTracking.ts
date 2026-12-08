import { useState, useEffect, useCallback, useRef } from 'react';
import type * as Location from 'expo-location';
import {
  getCurrentCoords,
  requestLocationPermission,
  watchCoords,
} from '../lib/actions/location.actions';
import {
  createLocationTrackingSession,
  type LocationTrackerState,
  type LocationTrackingSession,
} from '../lib/actions/locationSession.actions';
import {
  calculateDistance,
  calculateHaversineDistance,
  formatDistance,
  isWithinRadius,
  isDuplicateCandidate,
} from '../lib/actions/geo.actions';
import type { Coordinates } from '../lib/types/geo.types';
import type {
  LocationTrackingOptions,
  LocationTrackingResult,
} from '../lib/types/location.types';

export {
  calculateDistance,
  calculateHaversineDistance,
  formatDistance,
  isWithinRadius,
  isDuplicateCandidate,
};

export interface ExtendedLocationTrackingResult extends LocationTrackingResult {
  /** Hitung jarak dari posisi user saat ini ke koordinat target (meter) */
  getDistanceTo: (target: Coordinates) => number | null;
  /** Format jarak dari posisi user saat ini ke koordinat target (contoh: "25 m", "1.2 km") */
  formatDistanceTo: (target: Coordinates) => string;
}

export { type LocationTrackingOptions, type LocationTrackingResult };

const INITIAL_STATE: LocationTrackerState<Location.LocationObjectCoords> = {
  coords: null,
  errorMsg: null,
  isLoading: true,
  permissionGranted: false,
};

/**
 * React Hook utama untuk melacak lokasi dan kalkulasi jarak spasial Haversine di frontend.
 * Memenuhi spesifikasi Pertemuan 9, Pertemuan 13 (Zero Memory Leak), & PRD F-02, F-11.
 */
export function useLocationTracking(
  options: LocationTrackingOptions = {}
): ExtendedLocationTrackingResult {
  const [state, setState] =
    useState<LocationTrackerState<Location.LocationObjectCoords>>(INITIAL_STATE);

  const sessionRef = useRef<LocationTrackingSession | null>(null);
  const { distanceInterval, timeInterval, accuracy } = options;

  useEffect(() => {
    const session = createLocationTrackingSession<Location.LocationObjectCoords>(
      {
        requestPermission: requestLocationPermission,
        getCurrentCoords,
        watchCoords,
      },
      (patch) => {
        setState((prev) => ({ ...prev, ...patch }));
      }
    );
    sessionRef.current = session;
    void session.start({ distanceInterval, timeInterval, accuracy });

    return () => {
      session.dispose();
      sessionRef.current = null;
    };
  }, [accuracy, distanceInterval, timeInterval]);

  const refresh = useCallback(async () => {
    await sessionRef.current?.start({ distanceInterval, timeInterval, accuracy });
  }, [accuracy, distanceInterval, timeInterval]);

  const getDistanceTo = useCallback(
    (target: Coordinates): number | null => {
      if (!state.coords) return null;
      return calculateDistance(
        {
          latitude: state.coords.latitude,
          longitude: state.coords.longitude,
        },
        target
      );
    },
    [state.coords]
  );

  const formatDistanceTo = useCallback(
    (target: Coordinates): string => {
      const dist = getDistanceTo(target);
      return formatDistance(dist);
    },
    [getDistanceTo]
  );

  return {
    coords: state.coords,
    errorMsg: state.errorMsg,
    isLoading: state.isLoading,
    permissionGranted: state.permissionGranted,
    refresh,
    getDistanceTo,
    formatDistanceTo,
  };
}
