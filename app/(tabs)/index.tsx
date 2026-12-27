import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/feed.style';
import { useLocationTracking } from '../../hooks/useLocationTracking';
import { useAuth } from '../../hooks/useAuth';
import { useMamoriStore, mamoriStore } from '../../stores/useMamoriStore';
import { useIncidentFeedController } from '../../hooks/useIncidentFeedController';
import { CATEGORY_METADATA } from '../../lib/constants/incident.constants';
import {
  FEED_FLATLIST_PERF_CONFIG,
  quantizeCampusDistanceMeters,
} from '../../lib/actions/performance.actions';
import type {
  IncidentCategory,
  IncidentItem,
  IncidentPhotoType,
  IncidentStatus,
  IncidentVoteType,
} from '../../lib/types/incident.types';
import { updateIncidentStatusRemote } from '../../lib/actions/incident.actions';
import { IncidentFeedCard } from '../../components/feed/IncidentFeedCard';
import {
  FeedFilterSheet,
  SEVERITY_FILTERS,
  SORT_OPTIONS,
  STATUS_FILTERS,
} from '../../components/feed/FeedFilterSheet';
import { IncidentDetailSheet } from '../../components/feed/IncidentDetailSheet';
import { AuthSheet } from '../../components/auth/AuthSheet';
import { SyncAndOfflineBanner } from '../../components/common/SyncAndOfflineBanner';
import { FeedSkeletonList } from '../../components/common/SkeletonLoader';
import { MamoriLogo } from '../../components/common/MamoriLogo';

const FILTER_OPTIONS: { key: 'all' | IncidentCategory; label: string }[] = [
  { key: 'all', label: 'Semua Laporan' },
  { key: 'bencana', label: 'Risiko K3 & Evakuasi' },
  { key: 'listrik', label: 'Kelistrikan & Lampu' },
  { key: 'drainase', label: 'Drainase & Genangan' },
  { key: 'pohon', label: 'Pohon & Area Luar' },
  { key: 'fasilitas', label: 'Fasilitas Gedung' },
  { key: 'kebersihan', label: 'Kebersihan' },
];

const keyExtractor = (item: IncidentItem) => item.id;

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
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const {
    feedMaxWidth,
    isCompactHeight,
    isLandscape,
    useLandscapePostCard,
    landscapeFeedMaxWidth,
  } = useResponsiveLayout();
  const columnWidth = useLandscapePostCard ? landscapeFeedMaxWidth : feedMaxWidth;
  const { coords, getDistanceTo } = useLocationTracking();
  const { isAuthenticated, profile, user } = useAuth();
  const currentUserId = user?.id ?? profile?.id;

  const incidents = useMamoriStore((s) => s.incidents);
  const upvotedIds = useMamoriStore((s) => s.upvotedIds);
  const resolvedVotedIds = useMamoriStore((s) => s.resolvedVotedIds);
  const isLoadingFeed = useMamoriStore((s) => s.isLoadingFeed);
  const isRefreshing = useMamoriStore((s) => s.isRefreshing);
  const refreshIncidents = useMamoriStore((s) => s.refreshIncidents);
  const toggleUpvote = useMamoriStore((s) => s.toggleUpvote);
  const deleteIncident = useMamoriStore((s) => s.deleteIncident);
  const adjustCommentsCount = useMamoriStore((s) => s.adjustCommentsCount);

  const userCoords = useMemo(
    () => (coords ? { latitude: coords.latitude, longitude: coords.longitude } : null),
    [coords]
  );

  const {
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
  } = useIncidentFeedController({ incidents, userCoords });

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
  const scrollRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    displayedIncidentsRef.current = displayedIncidents;
  }, [displayedIncidents]);

  useEffect(() => {
    return () => {
      if (scrollRetryTimerRef.current) {
        clearTimeout(scrollRetryTimerRef.current);
        scrollRetryTimerRef.current = null;
      }
    };
  }, []);

  const handleUpvote = useCallback(
    (incidentId: string, voteType: IncidentVoteType = 'still_there') => {
      if (!isAuthenticated) {
        setAuthSheetVisible(true);
        return;
      }
      if (voteType === 'still_there' && currentUserId) {
        const target = mamoriStore
          .getState()
          .incidents.find((inc) => inc.id === incidentId);
        if (target?.reporterId === currentUserId) {
          Alert.alert(
            'Laporan Anda Sendiri',
            'Dukungan awal Anda (1 suara) sudah otomatis tercatat saat mengunggah laporan ini.'
          );
          return;
        }
      }
      void toggleUpvote(incidentId, voteType, currentUserId);
    },
    [currentUserId, isAuthenticated, toggleUpvote]
  );

  const handleVoteResolved = useCallback(
    (incidentId: string) => {
      handleUpvote(incidentId, 'resolved');
    },
    [handleUpvote]
  );

  const handleDeleteIncident = useCallback(
    (incidentId: string) => {
      Alert.alert(
        'Hapus Postingan?',
        'Laporan beserta foto dan komentarnya akan dihapus permanen.',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hapus',
            style: 'destructive',
            onPress: async () => {
              const res = await deleteIncident(incidentId);
              if (!res.ok) {
                Alert.alert(
                  'Gagal Menghapus',
                  res.errorMessage || 'Periksa koneksi Anda lalu coba lagi.'
                );
                return;
              }
              setDetailIncident(null);
            },
          },
        ]
      );
    },
    [deleteIncident]
  );

  const handleRequireAuthFromDetail = useCallback(() => {
    setDetailIncident(null);
    setAuthSheetVisible(true);
  }, []);

  const handlePressAuthor = useCallback(
    (userId: string) => {
      router.push(`/user/${userId}`);
    },
    [router]
  );

  const handleAddPhoto = useCallback(
    (incident: IncidentItem, mode: IncidentPhotoType) => {
      router.push({
        pathname: '/(tabs)/report',
        params: {
          targetIncidentId: incident.id,
          targetIncidentTitle: incident.title,
          photoMode: mode,
        },
      });
    },
    [router]
  );

  const handleStaffStatusChange = useCallback(
    async (incidentId: string, status: IncidentStatus) => {
      const res = await updateIncidentStatusRemote(incidentId, status);
      if (res.ok) {
        await refreshIncidents();
      }
    },
    [refreshIncidents]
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
      clearSearchQuery();
    }
  }, [targetIncidentId, focusTs, incidents, resetAllFilters, clearSearchQuery]);

  useEffect(() => {
    const pendingId = pendingScrollIdRef.current;
    if (!pendingId) return;

    const index = displayedIncidents.findIndex((item) => item.id === pendingId);
    if (index === -1) return;

    pendingScrollIdRef.current = null;

    const scrollTimer = setTimeout(() => {
      setHighlightedIncidentId(pendingId);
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

  const handleCloseFilterSheet = useCallback(() => {
    setFilterSheetVisible(false);
  }, []);

  const handleCloseDetailSheet = useCallback(() => {
    setDetailIncident(null);
  }, []);

  const handleCloseAuthSheet = useCallback(() => {
    setAuthSheetVisible(false);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: IncidentItem }) => {
      const campusDistance = quantizeCampusDistanceMeters(
        getDistanceTo(item.coordinates)
      );
      const isOwnReport = Boolean(
        currentUserId && item.reporterId === currentUserId
      );
      const isUpvoted = Boolean(upvotedIds[item.id]);

      return (
        <IncidentFeedCard
          incident={item}
          distanceMeters={campusDistance}
          hasUpvoted={isUpvoted}
          isOwnReport={isOwnReport}
          hasResolvedVote={Boolean(resolvedVotedIds[item.id])}
          isHighlighted={highlightedIncidentId === item.id}
          onUpvote={handleUpvote}
          onOpenMap={handleOpenMap}
          onPressDetails={setDetailIncident}
          onPressAuthor={handlePressAuthor}
          onAddPhoto={handleAddPhoto}
        />
      );
    },
    [
      currentUserId,
      getDistanceTo,
      upvotedIds,
      resolvedVotedIds,
      highlightedIncidentId,
      handleUpvote,
      handleOpenMap,
      handlePressAuthor,
      handleAddPhoto,
    ]
  );

  const activeDetailIncident = useMemo(() => {
    if (!detailIncident) return null;
    return incidents.find((i) => i.id === detailIncident.id) ?? detailIncident;
  }, [detailIncident, incidents]);

  const detailDistanceMeters = useMemo(
    () =>
      activeDetailIncident
        ? getDistanceTo(activeDetailIncident.coordinates)
        : null,
    [activeDetailIncident, getDistanceTo]
  );

  const feedHeaderChrome = (
    <View style={styles.chromeSurface}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: isCompactHeight ? 6 : Math.max(insets.top, 10) + 4,
            maxWidth: columnWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        <MamoriLogo size="md" />

        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cari laporan kampus"
            hitSlop={10}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            onPress={handleToggleSearch}
          >
            <Ionicons
              name={searchOpen ? 'close' : 'search-outline'}
              size={15}
              color={colors.textMain}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Urutkan dan saring laporan"
            hitSlop={10}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            onPress={() => setFilterSheetVisible(true)}
          >
            <Ionicons name="options-outline" size={15} color={colors.textMain} />
            {hasCustomSortOrFilter && <View style={styles.activeFilterDot} />}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lihat pantauan prioritas di peta"
            hitSlop={10}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            onPress={() => router.push('/(tabs)/map')}
          >
            <Ionicons name="notifications-outline" size={15} color={colors.textMain} />
            {urgentCount > 0 && <View style={styles.alertBadgeDot} />}
          </Pressable>
        </View>
      </View>

      {searchOpen && (
        <View
          style={[
            styles.searchBarRow,
            { maxWidth: columnWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            autoFocus
            style={styles.searchInput}
            placeholder="Cari gedung, masalah, atau pelapor..."
            placeholderTextColor={colors.textLight}
            value={searchText}
            onChangeText={handleSearchChange}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {isSearching ? (
            <ActivityIndicator size="small" color={colors.textMain} />
          ) : searchText.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hapus teks pencarian"
              hitSlop={8}
              onPress={() => handleSearchChange('')}
            >
              <Ionicons name="close-circle" size={16} color={colors.textLight} />
            </Pressable>
          ) : null}
        </View>
      )}

      <SyncAndOfflineBanner />

      <View
        style={[
          styles.catRail,
          { maxWidth: columnWidth, width: '100%', alignSelf: 'center' },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.catRailContent}
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = selectedCategory === opt.key;
            const iconName =
              opt.key === 'all'
                ? 'apps-outline'
                : (CATEGORY_METADATA[opt.key].icon as React.ComponentProps<typeof Ionicons>['name']);
            const shortTitle =
              opt.key === 'all' ? 'Semua' : CATEGORY_METADATA[opt.key].label;
            return (
              <Pressable
                key={opt.key}
                accessibilityRole="tab"
                accessibilityLabel={`Topik ${shortTitle}`}
                accessibilityState={{ selected: active }}
                hitSlop={{ top: 6, bottom: 6, left: 0, right: 0 }}
                onPress={() => setSelectedCategory(opt.key)}
                style={({ pressed }) => [
                  styles.catTab,
                  pressed && styles.catTabPressed,
                ]}
              >
                <Ionicons
                  name={iconName}
                  size={15}
                  color={active ? colors.textMain : colors.textMuted}
                />
                <Text
                  style={[
                    styles.catTabText,
                    active && styles.catTabTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {shortTitle}
                </Text>
                {active && <View style={styles.catTabIndicator} />}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {hasCustomSortOrFilter && (
        <View
          style={[
            styles.activeFilterBanner,
            { maxWidth: columnWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          <Text style={styles.activeFilterText} numberOfLines={1}>
            {[
              sortOption !== 'newest'
                ? SORT_OPTIONS.find((s) => s.key === sortOption)?.label
                : null,
              severityFilter !== 'all'
                ? `Urgensi ${SEVERITY_FILTERS.find((s) => s.key === severityFilter)?.label}`
                : null,
              statusFilter !== 'all'
                ? STATUS_FILTERS.find((s) => s.key === statusFilter)?.label
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset semua filter dan pengurutan"
            onPress={resetAllFilters}
            hitSlop={8}
          >
            <Text style={styles.resetFilterText}>Atur ulang</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        isCompactHeight && { paddingTop: insets.top },
        isLandscape && {
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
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
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={isCompactHeight ? feedHeaderChrome : undefined}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.feedContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={FEED_FLATLIST_PERF_CONFIG.initialNumToRender}
          maxToRenderPerBatch={FEED_FLATLIST_PERF_CONFIG.maxToRenderPerBatch}
          windowSize={FEED_FLATLIST_PERF_CONFIG.windowSize}
          updateCellsBatchingPeriod={FEED_FLATLIST_PERF_CONFIG.updateCellsBatchingPeriod}
          removeClippedSubviews={Platform.OS === 'android'}
          onScrollToIndexFailed={(info) => {
            const offset = info.averageItemLength * info.index;
            flatListRef.current?.scrollToOffset({ offset, animated: false });
            if (scrollRetryTimerRef.current) {
              clearTimeout(scrollRetryTimerRef.current);
            }
            scrollRetryTimerRef.current = setTimeout(() => {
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

      <FeedFilterSheet
        visible={filterSheetVisible}
        sortOption={sortOption}
        severityFilter={severityFilter}
        statusFilter={statusFilter}
        hasCustomSortOrFilter={hasCustomSortOrFilter}
        onClose={handleCloseFilterSheet}
        onSelectSort={setSortOption}
        onSelectSeverity={setSeverityFilter}
        onSelectStatus={setStatusFilter}
        onReset={resetSortAndAdvancedFilters}
      />

      <IncidentDetailSheet
        incident={activeDetailIncident}
        distanceMeters={detailDistanceMeters}
        currentUserId={currentUserId}
        hasUpvoted={
          activeDetailIncident
            ? Boolean(upvotedIds[activeDetailIncident.id])
            : false
        }
        isOwnReport={Boolean(
          activeDetailIncident &&
            currentUserId &&
            activeDetailIncident.reporterId === currentUserId
        )}
        hasResolvedVote={
          activeDetailIncident
            ? Boolean(resolvedVotedIds[activeDetailIncident.id])
            : false
        }
        isStaffOrAdmin={
          profile?.role === 'staff' || profile?.role === 'admin'
        }
        isAdmin={profile?.role === 'admin'}
        onClose={handleCloseDetailSheet}
        onOpenMap={handleOpenMap}
        onPressAuthor={handlePressAuthor}
        onAddPhoto={handleAddPhoto}
        onVoteStillThere={(incId) => handleUpvote(incId, 'still_there')}
        onVoteResolved={handleVoteResolved}
        onStaffStatusChange={handleStaffStatusChange}
        onDeleteIncident={handleDeleteIncident}
        onRequireAuth={handleRequireAuthFromDetail}
        onCommentsCountDelta={adjustCommentsCount}
      />

      {/* Switcher Untuk Anda / Terdekat - vertikal menempel di sisi kanan, tengah layar */}
      <View style={styles.thumbModeDock}>
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Lini masa Untuk Anda"
          accessibilityState={{ selected: feedMode === 'for_you' }}
          hitSlop={6}
          style={[
            styles.thumbModeBtn,
            feedMode === 'for_you' && styles.thumbModeBtnActive,
          ]}
          onPress={() => selectFeedMode('for_you')}
        >
          <Ionicons
            name={feedMode === 'for_you' ? 'sparkles' : 'sparkles-outline'}
            size={15}
            color={feedMode === 'for_you' ? colors.textInverse : colors.textMuted}
          />
          <Text
            style={[
              styles.thumbModeText,
              feedMode === 'for_you' && styles.thumbModeTextActive,
            ]}
          >
            Untuk Anda
          </Text>
        </Pressable>

        <View style={styles.thumbModeBtnDivider} />

        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Lini masa Terdekat"
          accessibilityState={{ selected: feedMode === 'nearby' }}
          hitSlop={6}
          style={[
            styles.thumbModeBtn,
            feedMode === 'nearby' && styles.thumbModeBtnActive,
          ]}
          onPress={() => selectFeedMode('nearby')}
        >
          <Ionicons
            name={feedMode === 'nearby' ? 'navigate' : 'navigate-outline'}
            size={15}
            color={feedMode === 'nearby' ? colors.textInverse : colors.textMuted}
          />
          <Text
            style={[
              styles.thumbModeText,
              feedMode === 'nearby' && styles.thumbModeTextActive,
            ]}
          >
            Terdekat
          </Text>
        </Pressable>
      </View>

      <AuthSheet
        visible={authSheetVisible}
        onClose={handleCloseAuthSheet}
        title="Masuk untuk Konfirmasi"
        subtitle="Konfirmasi 'Masih ada' memerlukan akun sivitas UMM agar prioritas penanganan tercatat valid."
      />
    </View>
  );
}
