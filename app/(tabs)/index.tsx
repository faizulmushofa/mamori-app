import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  Modal,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/feed.style';
import {
  CATEGORY_METADATA,
  STATUS_METADATA,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import type {
  IncidentCategory,
  IncidentItem,
  IncidentSeverity,
} from '../../lib/types/incident.types';
import { useLocationTracking, formatDistance } from '../../hooks/useLocationTracking';
import { useAuth } from '../../hooks/useAuth';
import { useMamoriStore } from '../../stores/useMamoriStore';
import {
  createIncidentSearchPipeline,
  type FeedSortMode,
  type FeedSortOption,
  type FeedStatusFilter,
} from '../../lib/actions/rxjs.actions';
import { IncidentFeedCard } from '../../components/feed/IncidentFeedCard';
import { AuthSheet } from '../../components/auth/AuthSheet';
import { SyncAndOfflineBanner } from '../../components/common/SyncAndOfflineBanner';
import { FeedSkeletonList } from '../../components/common/SkeletonLoader';

const FILTER_OPTIONS: Array<{ key: 'all' | IncidentCategory; label: string }> = [
  { key: 'all', label: 'Semua Laporan' },
  { key: 'bencana', label: 'Risiko K3 & Evakuasi' },
  { key: 'listrik', label: 'Kelistrikan & Lampu' },
  { key: 'drainase', label: 'Drainase & Genangan' },
  { key: 'pohon', label: 'Pohon & Area Luar' },
  { key: 'fasilitas', label: 'Fasilitas Gedung' },
  { key: 'kebersihan', label: 'Kebersihan' },
];

const SORT_OPTIONS: Array<{
  key: FeedSortOption;
  label: string;
  icon: 'time-outline' | 'trending-up-outline' | 'alert-circle-outline' | 'navigate-outline';
}> = [
  { key: 'newest', label: 'Terbaru', icon: 'time-outline' },
  { key: 'most_confirmed', label: 'Paling Banyak Dikonfirmasi', icon: 'trending-up-outline' },
  { key: 'highest_severity', label: 'Urgensi Tertinggi', icon: 'alert-circle-outline' },
  { key: 'nearby', label: 'Terdekat dari Saya', icon: 'navigate-outline' },
];

const SEVERITY_FILTERS: Array<{ key: 'all' | IncidentSeverity; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'tinggi', label: 'Darurat' },
  { key: 'sedang', label: 'Sedang' },
  { key: 'rendah', label: 'Rendah' },
];

const STATUS_FILTERS: Array<{ key: FeedStatusFilter; label: string }> = [
  { key: 'all', label: 'Semua Status' },
  { key: 'active', label: 'Belum Selesai' },
  { key: 'resolved', label: 'Sudah Selesai' },
];

/**
 * Tab 1: Lini Masa Sosial-Akademik Mamori (Instagram x Quora)
 */
export default function FeedScreen() {
  const router = useRouter();
  const { incidentId: targetIncidentId, focusTs } = useLocalSearchParams<{
    incidentId?: string;
    focusTs?: string;
  }>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { feedMaxWidth, modalMaxWidth, isCompactHeight } = useResponsiveLayout();
  const { coords, getDistanceTo } = useLocationTracking();
  const { isAuthenticated } = useAuth();

  const incidents = useMamoriStore((s) => s.incidents);
  const upvotedIds = useMamoriStore((s) => s.upvotedIds);
  const isLoadingFeed = useMamoriStore((s) => s.isLoadingFeed);
  const isRefreshing = useMamoriStore((s) => s.isRefreshing);
  const refreshIncidents = useMamoriStore((s) => s.refreshIncidents);
  const toggleUpvote = useMamoriStore((s) => s.toggleUpvote);

  const [feedMode, setFeedMode] = useState<FeedSortMode>('for_you');
  const [sortOption, setSortOption] = useState<FeedSortOption>('newest');
  const [selectedCategory, setSelectedCategory] = useState<'all' | IncidentCategory>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | IncidentSeverity>('all');
  const [statusFilter, setStatusFilter] = useState<FeedStatusFilter>('all');
  const [onlyEvacuation, setOnlyEvacuation] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchText, setSearchText] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [displayedIncidents, setDisplayedIncidents] = useState<IncidentItem[]>(incidents);

  const [filterSheetVisible, setFilterSheetVisible] = useState<boolean>(false);
  const [detailIncident, setDetailIncident] = useState<IncidentItem | null>(null);
  const [authSheetVisible, setAuthSheetVisible] = useState<boolean>(false);
  const [highlightedIncidentId, setHighlightedIncidentId] = useState<string | null>(
    null
  );

  const flatListRef = useRef<FlatList<IncidentItem> | null>(null);
  const pendingScrollIdRef = useRef<string | null>(null);
  const lastHandledFocusKeyRef = useRef<string | null>(null);
  const displayedIncidentsRef = useRef<IncidentItem[]>(displayedIncidents);
  displayedIncidentsRef.current = displayedIncidents;
  const pipelineRef = useRef<ReturnType<typeof createIncidentSearchPipeline> | null>(null);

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
    setFeedMode(sortOption === 'nearby' ? 'nearby' : 'for_you');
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

  const hasCustomSortOrFilter =
    sortOption !== 'newest' ||
    severityFilter !== 'all' ||
    statusFilter !== 'all' ||
    onlyEvacuation;

  const hasAnyActiveFilter = selectedCategory !== 'all' || hasCustomSortOrFilter;

  const resetAllFilters = useCallback(() => {
    setSelectedCategory('all');
    setSortOption('newest');
    setSeverityFilter('all');
    setStatusFilter('all');
    setOnlyEvacuation(false);
    setFeedMode('for_you');
  }, []);

  useEffect(() => {
    pipelineRef.current?.setUserCoords(
      coords ? { latitude: coords.latitude, longitude: coords.longitude } : null
    );
  }, [coords]);

  const handleSearchChange = useCallback((text: string) => {
    setSearchText(text);
    pipelineRef.current?.setQuery(text);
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

  const urgentCount = useMemo(
    () =>
      incidents.filter(
        (item) => item.evacuationBarrier && item.status !== 'selesai'
      ).length,
    [incidents]
  );

  const handleUpvote = useCallback(
    (incidentId: string) => {
      if (!isAuthenticated) {
        setAuthSheetVisible(true);
        return;
      }
      toggleUpvote(incidentId);
    },
    [isAuthenticated, toggleUpvote]
  );

  useEffect(() => {
    if (!targetIncidentId) return;
    const focusKey = `${targetIncidentId}:${focusTs ?? ''}`;
    if (lastHandledFocusKeyRef.current === focusKey) return;

    const targetExists = incidents.some((item) => item.id === targetIncidentId);
    if (!targetExists) return;

    lastHandledFocusKeyRef.current = focusKey;
    pendingScrollIdRef.current = targetIncidentId;

    const isCurrentlyVisible = displayedIncidentsRef.current.some(
      (item) => item.id === targetIncidentId
    );
    if (!isCurrentlyVisible) {
      resetAllFilters();
      setSearchText('');
      pipelineRef.current?.setQuery('');
    }
  }, [targetIncidentId, focusTs, incidents, resetAllFilters]);

  useEffect(() => {
    const pendingId = pendingScrollIdRef.current;
    if (!pendingId) return;

    const index = displayedIncidents.findIndex((item) => item.id === pendingId);
    if (index === -1) return;

    pendingScrollIdRef.current = null;
    setHighlightedIncidentId(pendingId);

    const scrollTimer = setTimeout(() => {
      flatListRef.current?.scrollToIndex({
        index,
        animated: true,
        viewPosition: 0.08,
      });
    }, 120);

    const highlightTimer = setTimeout(() => {
      setHighlightedIncidentId((curr) => (curr === pendingId ? null : curr));
    }, 2400);

    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(highlightTimer);
    };
  }, [displayedIncidents, focusTs]);

  const handleOpenMap = useCallback(
    (incident: IncidentItem) => {
      router.push({
        pathname: '/(tabs)/map',
        params: { incidentId: incident.id, focusTs: String(Date.now()) },
      });
    },
    [router]
  );

  const renderItem = useCallback(
    ({ item }: { item: IncidentItem }) => {
      const rawDistance = getDistanceTo(item.coordinates);
      const campusDistance =
        rawDistance != null && rawDistance <= 2000 ? rawDistance : null;
      const isUpvoted = Boolean(upvotedIds[item.id]);

      return (
        <IncidentFeedCard
          incident={item}
          distanceMeters={campusDistance}
          hasUpvoted={isUpvoted}
          isHighlighted={highlightedIncidentId === item.id}
          onUpvote={handleUpvote}
          onOpenMap={handleOpenMap}
          onPressDetails={setDetailIncident}
        />
      );
    },
    [getDistanceTo, upvotedIds, highlightedIncidentId, handleUpvote, handleOpenMap]
  );

  const feedHeaderChrome = (
    <>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: isCompactHeight ? 6 : Math.max(insets.top, 12) + 4,
            paddingBottom: isCompactHeight ? 6 : 10,
            maxWidth: feedMaxWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        <Text style={styles.wordmark}>Mamori</Text>

        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cari laporan kampus"
            hitSlop={8}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            onPress={handleToggleSearch}
          >
            <Ionicons
              name={searchOpen ? 'close-outline' : 'search-outline'}
              size={22}
              color={colors.textMain}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Urutkan dan saring laporan"
            hitSlop={8}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            onPress={() => setFilterSheetVisible(true)}
          >
            <Ionicons name="options-outline" size={22} color={colors.textMain} />
            {hasCustomSortOrFilter && <View style={styles.activeFilterDot} />}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lihat pantauan prioritas di peta"
            hitSlop={8}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            onPress={() => router.push('/(tabs)/map')}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.textMain} />
            {urgentCount > 0 && <View style={styles.alertBadgeDot} />}
          </Pressable>
        </View>
      </View>

      {searchOpen && (
        <View
          style={[
            styles.searchBarRow,
            { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          <Ionicons name="search-outline" size={17} color={colors.textMuted} />
          <TextInput
            autoFocus
            style={styles.searchInput}
            placeholder="Cari gedung (mis. GKB 3), masalah, atau pelapor..."
            placeholderTextColor={colors.textLight}
            value={searchText}
            onChangeText={handleSearchChange}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {isSearching ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : searchText.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hapus teks pencarian"
              hitSlop={8}
              onPress={() => handleSearchChange('')}
            >
              <Ionicons name="close-circle" size={17} color={colors.textLight} />
            </Pressable>
          ) : null}
        </View>
      )}

      <SyncAndOfflineBanner />

      {isCompactHeight ? (
        <View
          style={[
            styles.compactCatStrip,
            { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.compactCatContent}
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = selectedCategory === opt.key;
              const iconName =
                opt.key === 'all'
                  ? 'apps-outline'
                  : (CATEGORY_METADATA[opt.key].icon as any);
              const shortTitle =
                opt.key === 'all' ? 'Semua' : CATEGORY_METADATA[opt.key].label;
              return (
                <Pressable
                  key={opt.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter ${shortTitle}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedCategory(opt.key)}
                  style={({ pressed }) => [
                    styles.compactCatChip,
                    active && styles.compactCatChipActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name={iconName}
                    size={14}
                    color={active ? colors.verified : colors.textMain}
                  />
                  <Text
                    style={[
                      styles.compactCatText,
                      active && styles.compactCatTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {shortTitle}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <View
          style={[
            styles.storyStrip,
            { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storyStripContent}
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = selectedCategory === opt.key;
              const iconName =
                opt.key === 'all'
                  ? 'apps-outline'
                  : (CATEGORY_METADATA[opt.key].icon as any);
              const shortTitle =
                opt.key === 'all' ? 'Semua' : CATEGORY_METADATA[opt.key].label;
              return (
                <Pressable
                  key={opt.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter ${shortTitle}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedCategory(opt.key)}
                  style={({ pressed }) => [
                    styles.storyItem,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[styles.storyRing, active && styles.storyRingActive]}
                  >
                    <View
                      style={[
                        styles.storyInner,
                        active && styles.storyInnerActive,
                      ]}
                    >
                      <Ionicons
                        name={iconName}
                        size={21}
                        color={active ? colors.verified : colors.textMain}
                      />
                    </View>
                  </View>
                  <Text
                    style={[
                      styles.storyLabel,
                      active && styles.storyLabelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {shortTitle}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      <View
        style={[
          styles.switcherRow,
          { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
        ]}
      >
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Lini masa Untuk Anda"
          accessibilityState={{ selected: feedMode === 'for_you' }}
          style={[
            styles.switcherTab,
            isCompactHeight && { paddingVertical: 8 },
          ]}
          onPress={() => {
            setFeedMode('for_you');
            if (sortOption === 'nearby') setSortOption('newest');
          }}
        >
          <Text
            style={[
              styles.switcherText,
              feedMode === 'for_you' && styles.switcherTextActive,
            ]}
          >
            Untuk Anda
          </Text>
          {feedMode === 'for_you' && <View style={styles.switcherIndicator} />}
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Lini masa Terdekat"
          accessibilityState={{ selected: feedMode === 'nearby' }}
          style={[
            styles.switcherTab,
            isCompactHeight && { paddingVertical: 8 },
          ]}
          onPress={() => {
            setFeedMode('nearby');
            setSortOption('nearby');
          }}
        >
          <Text
            style={[
              styles.switcherText,
              feedMode === 'nearby' && styles.switcherTextActive,
            ]}
          >
            Terdekat
          </Text>
          {feedMode === 'nearby' && <View style={styles.switcherIndicator} />}
        </Pressable>
      </View>

      {hasAnyActiveFilter && (
        <View
          style={[
            styles.activeFilterBanner,
            { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          <Text style={styles.activeFilterText} numberOfLines={1}>
            {[
              selectedCategory !== 'all'
                ? CATEGORY_METADATA[selectedCategory].label
                : null,
              sortOption !== 'newest'
                ? SORT_OPTIONS.find((s) => s.key === sortOption)?.label
                : null,
              severityFilter !== 'all'
                ? `Urgensi ${SEVERITY_FILTERS.find((s) => s.key === severityFilter)?.label}`
                : null,
              statusFilter !== 'all'
                ? STATUS_FILTERS.find((s) => s.key === statusFilter)?.label
                : null,
              onlyEvacuation ? 'Jalur Evakuasi' : null,
            ]
              .filter(Boolean)
              .join(' • ')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset semua filter dan pengurutan"
            onPress={resetAllFilters}
            hitSlop={8}
          >
            <Text style={styles.resetFilterText}>Reset</Text>
          </Pressable>
        </View>
      )}
    </>
  );

  return (
    <View style={[styles.container, isCompactHeight && { paddingTop: insets.top }]}>
      {!isCompactHeight && feedHeaderChrome}

      {isLoadingFeed && displayedIncidents.length === 0 ? (
        isCompactHeight ? (
          <ScrollView showsVerticalScrollIndicator={false}>
            {feedHeaderChrome}
            <FeedSkeletonList count={2} />
          </ScrollView>
        ) : (
          <FeedSkeletonList count={2} />
        )
      ) : (
        <FlatList
          ref={flatListRef}
          data={displayedIncidents}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListHeaderComponent={isCompactHeight ? feedHeaderChrome : undefined}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.feedContent}
          showsVerticalScrollIndicator={false}
          onScrollToIndexFailed={(info) => {
            const offset = info.averageItemLength * info.index;
            flatListRef.current?.scrollToOffset({ offset, animated: false });
            setTimeout(() => {
              flatListRef.current?.scrollToIndex({
                index: info.index,
                animated: true,
                viewPosition: 0.08,
              });
            }, 80);
          }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refreshIncidents}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons
                name={incidents.length === 0 ? 'document-text-outline' : 'search-outline'}
                size={30}
                color={colors.textLight}
              />
              <Text style={styles.emptyTitle}>
                {searchText.trim()
                  ? `Tidak ada hasil untuk "${searchText.trim()}"`
                  : incidents.length === 0
                  ? 'Belum ada laporan masuk dari sivitas kampus'
                  : 'Belum ada laporan pada filter ini'}
              </Text>
              <Pressable
                style={styles.emptyResetBtn}
                onPress={() => {
                  if (incidents.length === 0 && !searchText.trim() && !hasAnyActiveFilter) {
                    refreshIncidents();
                  } else {
                    resetAllFilters();
                    handleSearchChange('');
                  }
                }}
              >
                <Text style={styles.emptyResetText}>
                  {incidents.length === 0 && !searchText.trim() && !hasAnyActiveFilter
                    ? 'Muat Ulang Data'
                    : 'Atur Ulang Filter'}
                </Text>
              </Pressable>
            </View>
          }
        />
      )}

      <Modal
        visible={filterSheetVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterSheetVisible(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setFilterSheetVisible(false)}
          />
          <View
            style={[
              styles.sheetCard,
              {
                paddingBottom: Math.max(insets.bottom, 20),
                maxWidth: modalMaxWidth,
                width: '100%',
                alignSelf: 'center',
              },
            ]}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Urutkan & Saring Laporan</Text>
              {hasCustomSortOrFilter && (
                <Pressable
                  onPress={() => {
                    setSortOption('newest');
                    setSeverityFilter('all');
                    setStatusFilter('all');
                    setOnlyEvacuation(false);
                  }}
                >
                  <Text style={styles.resetFilterText}>Atur Ulang</Text>
                </Pressable>
              )}
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.sheetSectionLabel}>Urutkan Berdasarkan</Text>
              {SORT_OPTIONS.map((opt) => {
                const active = sortOption === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={styles.filterOptionRow}
                    onPress={() => setSortOption(opt.key)}
                  >
                    <View style={styles.filterOptionLeft}>
                      <Ionicons
                        name={opt.icon}
                        size={18}
                        color={active ? colors.verified : colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.filterOptionLabel,
                          active && styles.filterOptionLabelActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </View>
                    {active && (
                      <Ionicons name="checkmark" size={18} color={colors.verified} />
                    )}
                  </Pressable>
                );
              })}

              <Text style={styles.sheetSectionLabel}>Tingkat Urgensi</Text>
              <View style={styles.filterChipsRow}>
                {SEVERITY_FILTERS.map((opt) => {
                  const active = severityFilter === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setSeverityFilter(opt.key)}
                      style={[
                        styles.filterChip,
                        active && styles.filterChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.sheetSectionLabel}>Status Penanganan</Text>
              <View style={styles.filterChipsRow}>
                {STATUS_FILTERS.map((opt) => {
                  const active = statusFilter === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => setStatusFilter(opt.key)}
                      style={[
                        styles.filterChip,
                        active && styles.filterChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.evacFilterRow}>
                <Text style={styles.filterOptionLabel}>
                  Hanya Penghalang Jalur Evakuasi
                </Text>
                <Switch
                  value={onlyEvacuation}
                  onValueChange={setOnlyEvacuation}
                  trackColor={{ false: colors.border, true: colors.danger }}
                  thumbColor={colors.textOnAccent}
                />
              </View>
            </ScrollView>

            <Pressable
              style={({ pressed }) => [
                styles.applySheetBtn,
                pressed && styles.pressed,
              ]}
              onPress={() => setFilterSheetVisible(false)}
            >
              <Text style={styles.applySheetBtnText}>Terapkan</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={detailIncident !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailIncident(null)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setDetailIncident(null)}
          />
          {detailIncident && (
            <View
              style={[
                styles.detailSheetCard,
                {
                  paddingBottom: Math.max(insets.bottom, 20),
                  maxWidth: modalMaxWidth,
                  width: '100%',
                  alignSelf: 'center',
                },
              ]}
            >
              <View style={styles.sheetHandle} />
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.detailMetaRow}>
                  <Text style={styles.detailCategory}>
                    {CATEGORY_METADATA[detailIncident.category].label} •{' '}
                    {detailIncident.locationLabel || 'UMM Kampus 3'}
                  </Text>
                  <Text
                    style={[
                      styles.detailStatusText,
                      {
                        color: resolveBadgePalette(
                          STATUS_METADATA[detailIncident.status],
                          isDark
                        ).color,
                      },
                    ]}
                  >
                    {STATUS_METADATA[detailIncident.status].label}
                  </Text>
                </View>

                <Text style={styles.detailTitle}>{detailIncident.title}</Text>
                <Text style={styles.detailBody}>{detailIncident.description}</Text>

                <View style={styles.detailStatsBox}>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatLabel}>Pelapor</Text>
                    <Text style={styles.detailStatValue}>
                      {detailIncident.reporterName}
                    </Text>
                  </View>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatLabel}>Jarak</Text>
                    <Text style={styles.detailStatValue}>
                      {formatDistance(getDistanceTo(detailIncident.coordinates))}
                    </Text>
                  </View>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatLabel}>Dukungan</Text>
                    <Text style={styles.detailStatValue}>
                      {detailIncident.confirmationsCount} warga
                    </Text>
                  </View>
                </View>

                <View style={styles.detailActionsRow}>
                  <Pressable
                    style={styles.detailSecondaryBtn}
                    onPress={() => setDetailIncident(null)}
                  >
                    <Text style={styles.detailSecondaryText}>Tutup</Text>
                  </Pressable>
                  <Pressable
                    style={styles.detailPrimaryBtn}
                    onPress={() => {
                      const target = detailIncident;
                      setDetailIncident(null);
                      handleOpenMap(target);
                    }}
                  >
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={colors.textInverse}
                    />
                    <Text style={styles.detailPrimaryText}>Buka Titik Peta</Text>
                  </Pressable>
                </View>
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>

      <AuthSheet
        visible={authSheetVisible}
        onClose={() => setAuthSheetVisible(false)}
        title="Masuk untuk Konfirmasi"
        subtitle="Konfirmasi 'Masih ada' memerlukan akun sivitas UMM agar prioritas penanganan tercatat valid."
      />
    </View>
  );
}
