import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createIncidentSearchPipeline,
  type FeedSortOption,
  type FeedStatusFilter,
} from '../lib/actions/rxjs.actions';
import type { Coordinates } from '../lib/types/geo.types';
import type {
  IncidentCategory,
  IncidentItem,
  IncidentSeverity,
} from '../lib/types/incident.types';

export type FeedSortMode = 'for_you' | 'nearby';

interface UseIncidentFeedControllerParams {
  incidents: IncidentItem[];
  userCoords: Coordinates | null;
}

/**
 * Custom Hook pengelola pipeline reaktif RxJS untuk Lini Masa Mamori.
 *
 * Memisahkan business logic penapisan/pencarian reaktif dari komponen layar
 * `FeedScreen` (Separation of Concerns) dan menjamin Zero Memory Leak saat unmount.
 */
export function useIncidentFeedController({
  incidents,
  userCoords,
}: UseIncidentFeedControllerParams) {
  const [sortOption, setSortOption] = useState<FeedSortOption>('newest');
  const [selectedCategory, setSelectedCategory] = useState<'all' | IncidentCategory>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | IncidentSeverity>('all');
  const [statusFilter, setStatusFilter] = useState<FeedStatusFilter>('all');
  const [onlyEvacuation, setOnlyEvacuation] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchText, setSearchText] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [displayedIncidents, setDisplayedIncidents] = useState<IncidentItem[]>(incidents);

  const pipelineRef = useRef<ReturnType<typeof createIncidentSearchPipeline> | null>(null);

  // Mode dok kanan diturunkan langsung dari sortOption tanpa state ganda / cascading render
  const feedMode: FeedSortMode = sortOption === 'nearby' ? 'nearby' : 'for_you';

  useEffect(() => {
    const pipeline = createIncidentSearchPipeline({ debounceMs: 280 });
    pipelineRef.current = pipeline;

    const resultsSub = pipeline.results$.subscribe((filtered) => {
      setDisplayedIncidents(filtered);
    });
    const searchingSub = pipeline.isSearching$.subscribe((flag) => {
      setIsSearching(flag);
    });

    return () => {
      resultsSub.unsubscribe();
      searchingSub.unsubscribe();
      pipeline.dispose();
      pipelineRef.current = null;
    };
  }, []);

  useEffect(() => {
    pipelineRef.current?.setIncidents(incidents);
  }, [incidents]);

  useEffect(() => {
    pipelineRef.current?.setCategory(selectedCategory);
  }, [selectedCategory]);

  useEffect(() => {
    pipelineRef.current?.setSortOption(sortOption);
  }, [sortOption]);

  useEffect(() => {
    pipelineRef.current?.setSeverityFilter(severityFilter);
  }, [severityFilter]);

  useEffect(() => {
    pipelineRef.current?.setStatusFilter(statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    pipelineRef.current?.setOnlyEvacuation(onlyEvacuation);
  }, [onlyEvacuation]);

  useEffect(() => {
    pipelineRef.current?.setUserCoords(userCoords);
  }, [userCoords]);

  const hasCustomSortOrFilter =
    sortOption !== 'newest' ||
    severityFilter !== 'all' ||
    statusFilter !== 'all' ||
    onlyEvacuation;

  const hasAnyActiveFilter = selectedCategory !== 'all' || hasCustomSortOrFilter;

  const resetSortAndAdvancedFilters = useCallback(() => {
    setSortOption('newest');
    setSeverityFilter('all');
    setStatusFilter('all');
    setOnlyEvacuation(false);
  }, []);

  const resetAllFilters = useCallback(() => {
    setSelectedCategory('all');
    resetSortAndAdvancedFilters();
  }, [resetSortAndAdvancedFilters]);

  const handleSearchChange = useCallback((text: string) => {
    setSearchText(text);
    pipelineRef.current?.setQuery(text);
  }, []);

  const clearSearchQuery = useCallback(() => {
    setSearchText('');
    pipelineRef.current?.setQuery('');
  }, []);

  const handleToggleSearch = useCallback(() => {
    setSearchOpen((prev) => {
      const next = !prev;
      if (!next) {
        setSearchText('');
        pipelineRef.current?.setQuery('');
      }
      return next;
    });
  }, []);

  const selectFeedMode = useCallback((mode: FeedSortMode) => {
    if (mode === 'nearby') {
      setSortOption('nearby');
    } else {
      setSortOption((curr) => (curr === 'nearby' ? 'newest' : curr));
    }
  }, []);

  const urgentCount = useMemo(
    () =>
      incidents.filter(
        (item) => item.evacuationBarrier && item.status !== 'selesai'
      ).length,
    [incidents]
  );

  return {
    feedMode,
    selectFeedMode,
    sortOption,
    setSortOption,
    selectedCategory,
    setSelectedCategory,
    severityFilter,
    setSeverityFilter,
    statusFilter,
    setStatusFilter,
    onlyEvacuation,
    setOnlyEvacuation,
    searchOpen,
    searchText,
    isSearching,
    displayedIncidents,
    hasCustomSortOrFilter,
    hasAnyActiveFilter,
    urgentCount,
    resetSortAndAdvancedFilters,
    resetAllFilters,
    handleSearchChange,
    clearSearchQuery,
    handleToggleSearch,
  };
}
