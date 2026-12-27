import { useCallback, useEffect, useRef, useState } from 'react';
import { createDuplicateCandidatePipeline } from '../lib/actions/rxjs.actions';
import { DUPLICATE_RADIUS_METERS } from '../lib/actions/geo.actions';
import type {
  IncidentCategory,
  IncidentItem,
} from '../lib/types/incident.types';
import type { Coordinates } from '../lib/types/geo.types';

interface UseDuplicateDetectionOptions {
  incidents: IncidentItem[];
  category: IncidentCategory;
  coords: Coordinates | null;
  debounceMs?: number;
}

/**
 * Deteksi laporan serupa di sekitar koordinat laporan baru (radius 10 m).
 *
 * Mengelola siklus hidup pipeline RxJS + menyinkronkan input reaktif
 * (insiden, kategori, koordinat) sehingga layar tidak perlu menyentuh
 * `BehaviorSubject` secara langsung.
 */
export function useDuplicateDetection({
  incidents,
  category,
  coords,
  debounceMs = 260,
}: UseDuplicateDetectionOptions) {
  const pipelineRef = useRef<ReturnType<
    typeof createDuplicateCandidatePipeline
  > | null>(null);
  const [nearbyDuplicate, setNearbyDuplicate] = useState<IncidentItem | null>(
    null
  );

  useEffect(() => {
    const pipeline = createDuplicateCandidatePipeline({
      debounceMs,
      radiusMeters: DUPLICATE_RADIUS_METERS,
    });
    pipelineRef.current = pipeline;

    const subscription = pipeline.duplicateCandidate$.subscribe(
      setNearbyDuplicate
    );

    return () => {
      subscription.unsubscribe();
      pipeline.dispose();
      pipelineRef.current = null;
    };
  }, [debounceMs]);

  useEffect(() => {
    pipelineRef.current?.setIncidents(incidents);
  }, [incidents]);

  useEffect(() => {
    pipelineRef.current?.setCategory(category);
  }, [category]);

  useEffect(() => {
    pipelineRef.current?.setCoords(coords);
  }, [coords]);

  /** Meneruskan judul yang sedang diketik (di-debounce oleh pipeline). */
  const pushTitle = useCallback((text: string) => {
    pipelineRef.current?.setTitle(text);
  }, []);

  return { nearbyDuplicate, pushTitle, duplicateRadiusMeters: DUPLICATE_RADIUS_METERS };
}
