import type {
  LocationSubscription,
  LocationTrackingOptions,
  PermissionResult,
} from '../types/location.types.ts';

export interface LocationTrackerState<TCoords> {
  coords: TCoords | null;
  errorMsg: string | null;
  isLoading: boolean;
  permissionGranted: boolean;
}

export interface LocationTrackerDeps<TCoords> {
  requestPermission: () => Promise<PermissionResult>;
  getCurrentCoords: (accuracy?: LocationTrackingOptions['accuracy']) => Promise<TCoords>;
  watchCoords: (
    options: LocationTrackingOptions,
    onUpdate: (coords: TCoords) => void
  ) => Promise<LocationSubscription>;
}

export interface LocationTrackingSession {
  /** Mulai atau segarkan pelacakan lokasi (aman dipanggil berulang kali). */
  start: (options?: LocationTrackingOptions) => Promise<void>;
  /** Hentikan watcher aktif maupun watcher asinkron yang masih in-flight (Zero Memory Leak). */
  dispose: () => void;
  /** Apakah sesi sudah dibersihkan saat unmount. */
  isDisposed: () => boolean;
}

/**
 * Pengelola sesi pelacakan GPS bebas kebocoran memori (Zero Memory Leak).
 *
 * Menangani race-condition klasik React Native di mana komponen unmount ketika
 * Promise `requestPermission`, `getCurrentCoords`, atau `watchCoords` masih
 * berjalan di native thread: watcher yang terlambat selesai langsung dipanggil
 * `.remove()` dan tidak pernah memicu `setState` pada komponen yang sudah unmount.
 */
export function createLocationTrackingSession<TCoords>(
  deps: LocationTrackerDeps<TCoords>,
  onStateChange: (patch: Partial<LocationTrackerState<TCoords>>) => void
): LocationTrackingSession {
  let subscription: LocationSubscription | null = null;
  let disposed = false;
  let currentRunId = 0;

  const clearActiveSubscription = () => {
    if (subscription) {
      subscription.remove();
      subscription = null;
    }
  };

  const emit = (runId: number, patch: Partial<LocationTrackerState<TCoords>>) => {
    if (disposed || runId !== currentRunId) return;
    onStateChange(patch);
  };

  const start = async (options: LocationTrackingOptions = {}): Promise<void> => {
    if (disposed) return;

    const runId = ++currentRunId;
    clearActiveSubscription();

    emit(runId, { isLoading: true, errorMsg: null });

    try {
      const permission = await deps.requestPermission();
      if (disposed || runId !== currentRunId) return;

      if (permission.status !== 'granted') {
        emit(runId, {
          errorMsg: 'Izin akses lokasi ditolak',
          permissionGranted: false,
          isLoading: false,
        });
        return;
      }

      emit(runId, { permissionGranted: true });

      const initialCoords = await deps.getCurrentCoords(options.accuracy);
      if (disposed || runId !== currentRunId) return;

      emit(runId, {
        coords: initialCoords,
        isLoading: false,
      });

      const nextSub = await deps.watchCoords(options, (nextCoords) => {
        emit(runId, { coords: nextCoords });
      });

      // Jika komponen unmount atau ada pemanggilan refresh baru saat watchCoords in-flight,
      // segera bersihkan watcher native agar tidak bocor di latar belakang.
      if (disposed || runId !== currentRunId) {
        nextSub.remove();
        return;
      }

      subscription = nextSub;
    } catch (err) {
      if (disposed || runId !== currentRunId) return;
      emit(runId, {
        errorMsg: err instanceof Error ? err.message : 'Gagal mengakses GPS',
        isLoading: false,
      });
    }
  };

  const dispose = () => {
    disposed = true;
    currentRunId++;
    clearActiveSubscription();
  };

  return {
    start,
    dispose,
    isDisposed: () => disposed,
  };
}
