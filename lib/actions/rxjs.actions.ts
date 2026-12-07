import {
  BehaviorSubject,
  combineLatest,
  of,
  from,
  debounceTime,
  distinctUntilChanged,
  map,
  switchMap,
  catchError,
} from 'rxjs';
import type {
  IncidentCategory,
  IncidentItem,
  IncidentSeverity,
} from '../types/incident.types.ts';
import type { Coordinates } from '../types/geo.types.ts';
import {
  DUPLICATE_RADIUS_METERS,
  calculateHaversineDistance,
  isDuplicateCandidate,
} from './geo.actions.ts';

export type FeedSortMode = 'for_you' | 'nearby';
export type FeedSortOption =
  | 'newest'
  | 'most_confirmed'
  | 'highest_severity'
  | 'nearby';
export type FeedStatusFilter = 'all' | 'active' | 'resolved';

const SEVERITY_RANK: Record<IncidentSeverity, number> = {
  tinggi: 3,
  sedang: 2,
  rendah: 1,
};

export interface IncidentSearchPipelineOptions {
  debounceMs?: number;
  asyncSearcher?: (
    query: string,
    snapshot: IncidentItem[]
  ) => Promise<IncidentItem[]>;
}

/**
 * Pipeline Reaktif RxJS Pencarian & Penapisan Lini Masa / Peta (`debounceTime` -> `distinctUntilChanged` -> `switchMap`)
 */
export function createIncidentSearchPipeline(
  options: IncidentSearchPipelineOptions = {}
) {
  const { debounceMs = 280, asyncSearcher } = options;

  const query$ = new BehaviorSubject<string>('');
  const category$ = new BehaviorSubject<'all' | IncidentCategory>('all');
  const sortOption$ = new BehaviorSubject<FeedSortOption>('newest');
  const severityFilter$ = new BehaviorSubject<'all' | IncidentSeverity>('all');
  const statusFilter$ = new BehaviorSubject<FeedStatusFilter>('all');
  const onlyEvacuation$ = new BehaviorSubject<boolean>(false);
  const userCoords$ = new BehaviorSubject<Coordinates | null>(null);
  const incidents$ = new BehaviorSubject<IncidentItem[]>([]);
  const isSearching$ = new BehaviorSubject<boolean>(false);

  const normalizedQuery$ = query$.pipe(
    map((raw) => {
      if (raw.trim().length > 0) isSearching$.next(true);
      return raw;
    }),
    debounceTime(debounceMs),
    map((raw) => raw.trim().toLowerCase()),
    distinctUntilChanged()
  );

  const results$ = combineLatest([
    normalizedQuery$,
    category$,
    sortOption$,
    severityFilter$,
    statusFilter$,
    onlyEvacuation$,
    userCoords$,
    incidents$,
  ]).pipe(
    switchMap(
      ([
        query,
        category,
        sortOption,
        severityFilter,
        statusFilter,
        onlyEvacuation,
        coords,
        incidents,
      ]) => {
        const applyCategoryAndSort = (
          sourceList: IncidentItem[]
        ): IncidentItem[] => {
          const filtered = sourceList.filter((item) => {
            if (category !== 'all' && item.category !== category) return false;
            if (severityFilter !== 'all' && item.severity !== severityFilter) {
              return false;
            }
            if (statusFilter === 'active' && item.status === 'selesai') {
              return false;
            }
            if (statusFilter === 'resolved' && item.status !== 'selesai') {
              return false;
            }
            if (onlyEvacuation && !item.evacuationBarrier) return false;
            return true;
          });

          if (sortOption === 'nearby' && coords) {
            return [...filtered].sort((a, b) => {
              const dA = calculateHaversineDistance(coords, a.coordinates);
              const dB = calculateHaversineDistance(coords, b.coordinates);
              return dA - dB;
            });
          }

          if (sortOption === 'most_confirmed') {
            return [...filtered].sort((a, b) => {
              if (b.confirmationsCount !== a.confirmationsCount) {
                return b.confirmationsCount - a.confirmationsCount;
              }
              return (
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
              );
            });
          }

          if (sortOption === 'highest_severity') {
            return [...filtered].sort((a, b) => {
              const rankDiff =
                SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
              if (rankDiff !== 0) return rankDiff;
              if (b.evacuationBarrier !== a.evacuationBarrier) {
                return Number(b.evacuationBarrier) - Number(a.evacuationBarrier);
              }
              return (
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
              );
            });
          }

          return [...filtered].sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        };

      const filterLocalByQuery = (sourceList: IncidentItem[]): IncidentItem[] => {
        if (!query) return applyCategoryAndSort(sourceList);

        const matched = sourceList.filter((item) => {
          const haystack = [
            item.title,
            item.description,
            item.locationLabel ?? '',
            item.reporterName,
            item.category,
          ]
            .join(' ')
            .toLowerCase();

          return haystack.includes(query);
        });

        return applyCategoryAndSort(matched);
      };

      if (query && asyncSearcher) {
        return from(asyncSearcher(query, incidents)).pipe(
          map((matched) => {
            isSearching$.next(false);
            return applyCategoryAndSort(matched);
          }),
          catchError(() => {
            isSearching$.next(false);
            return of(filterLocalByQuery(incidents));
          })
        );
      }

      isSearching$.next(false);
      return of(filterLocalByQuery(incidents));
      }
    )
  );

  return {
    results$,
    isSearching$: isSearching$.asObservable(),
    setQuery: (q: string) => query$.next(q),
    setCategory: (cat: 'all' | IncidentCategory) => category$.next(cat),
    setSortMode: (mode: FeedSortMode) => {
      if (mode === 'nearby') {
        sortOption$.next('nearby');
      } else if (sortOption$.value === 'nearby') {
        sortOption$.next('newest');
      }
    },
    setSortOption: (opt: FeedSortOption) => sortOption$.next(opt),
    setSeverityFilter: (sev: 'all' | IncidentSeverity) =>
      severityFilter$.next(sev),
    setStatusFilter: (status: FeedStatusFilter) => statusFilter$.next(status),
    setOnlyEvacuation: (flag: boolean) => onlyEvacuation$.next(flag),
    setUserCoords: (coords: Coordinates | null) => userCoords$.next(coords),
    setIncidents: (items: IncidentItem[]) => incidents$.next(items),
    dispose: () => {
      query$.complete();
      category$.complete();
      sortOption$.complete();
      severityFilter$.complete();
      statusFilter$.complete();
      onlyEvacuation$.complete();
      userCoords$.complete();
      incidents$.complete();
      isSearching$.complete();
    },
  };
}

export interface DuplicateCandidatePipelineOptions {
  debounceMs?: number;
  radiusMeters?: number;
}

/**
 * Pipeline Reaktif RxJS Deteksi Kandidat Duplikat Spasial 10m di Layar Lapor
 */
export function createDuplicateCandidatePipeline(
  options: DuplicateCandidatePipelineOptions = {}
) {
  const {
    debounceMs = 260,
    radiusMeters = DUPLICATE_RADIUS_METERS,
  } = options;

  const title$ = new BehaviorSubject<string>('');
  const category$ = new BehaviorSubject<IncidentCategory>('fasilitas');
  const coords$ = new BehaviorSubject<Coordinates | null>(null);
  const incidents$ = new BehaviorSubject<IncidentItem[]>([]);

  const debouncedTitle$ = title$.pipe(
    debounceTime(debounceMs),
    map((val) => val.trim().toLowerCase()),
    distinctUntilChanged()
  );

  const distinctCoords$ = coords$.pipe(
    distinctUntilChanged((prev, curr) => {
      if (!prev && !curr) return true;
      if (!prev || !curr) return false;
      return (
        prev.latitude === curr.latitude && prev.longitude === curr.longitude
      );
    })
  );

  const duplicateCandidate$ = combineLatest([
    debouncedTitle$,
    category$.pipe(distinctUntilChanged()),
    distinctCoords$,
    incidents$,
  ]).pipe(
    switchMap(([typedTitle, category, coords, incidents]) => {
      if (!coords) return of<IncidentItem | null>(null);

      const candidate =
        incidents.find((existing) => {
          if (existing.status === 'selesai' || existing.status === 'ditolak') {
            return false;
          }
          const withinSpatialRadius = isDuplicateCandidate(
            coords,
            existing.coordinates,
            radiusMeters
          );
          if (!withinSpatialRadius) return false;

          if (existing.category === category) return true;
          if (typedTitle.length >= 4) {
            return existing.title.toLowerCase().includes(typedTitle);
          }
          return false;
        }) ?? null;

      return of(candidate);
    })
  );

  return {
    duplicateCandidate$,
    setTitle: (text: string) => title$.next(text),
    setCategory: (cat: IncidentCategory) => category$.next(cat),
    setCoords: (coords: Coordinates | null) => coords$.next(coords),
    setIncidents: (items: IncidentItem[]) => incidents$.next(items),
    dispose: () => {
      title$.complete();
      category$.complete();
      coords$.complete();
      incidents$.complete();
    },
  };
}
