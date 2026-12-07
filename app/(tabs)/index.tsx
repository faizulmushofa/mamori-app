import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Modal,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radii, typography } from '../../constants/tokens';
import { MOCK_INCIDENTS } from '../../data/mockIncidents';
import {
  CATEGORY_METADATA,
  STATUS_METADATA,
  type IncidentItem,
  type IncidentCategory,
} from '../../types/incident';
import { useLocationTracking, formatDistance } from '../../hooks/useLocationTracking';
import { useAuth } from '../../hooks/useAuth';
import { IncidentFeedCard } from '../../components/feed/IncidentFeedCard';
import { AuthSheet } from '../../components/auth/AuthSheet';

type FeedMode = 'for_you' | 'nearby';

const FILTER_OPTIONS: Array<{ key: 'all' | IncidentCategory; label: string }> = [
  { key: 'all', label: 'Semua Laporan' },
  { key: 'bencana', label: 'Risiko K3 & Evakuasi' },
  { key: 'listrik', label: 'Kelistrikan & Lampu' },
  { key: 'drainase', label: 'Drainase & Genangan' },
  { key: 'pohon', label: 'Pohon & Area Luar' },
  { key: 'fasilitas', label: 'Fasilitas Gedung' },
  { key: 'kebersihan', label: 'Kebersihan' },
];

/**
 * Tab 1: Lini Masa Sosial-Akademik Mamori (Instagram x Quora)
 * Kanvas putih bersih tanpa polusi kategori pelangi, mendukung urutan
 * "Untuk Anda" dan "Terdekat" (Haversine real-time).
 */
export default function FeedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getDistanceTo } = useLocationTracking();
  const { isAuthenticated } = useAuth();

  const [incidents, setIncidents] = useState<IncidentItem[]>(MOCK_INCIDENTS);
  const [feedMode, setFeedMode] = useState<FeedMode>('for_you');
  const [selectedCategory, setSelectedCategory] = useState<'all' | IncidentCategory>('all');
  const [filterSheetVisible, setFilterSheetVisible] = useState<boolean>(false);
  const [detailIncident, setDetailIncident] = useState<IncidentItem | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [upvotedIncidentIds, setUpvotedIncidentIds] = useState<Set<string>>(new Set());
  const [authSheetVisible, setAuthSheetVisible] = useState<boolean>(false);

  const urgentCount = useMemo(
    () => incidents.filter((item) => item.evacuationBarrier && item.status !== 'selesai').length,
    [incidents]
  );

  // Filter opsional + pengurutan berdasarkan tab ("Untuk Anda" vs "Terdekat")
  const displayedIncidents = useMemo(() => {
    const base =
      selectedCategory === 'all'
        ? incidents
        : incidents.filter((inc) => inc.category === selectedCategory);

    if (feedMode === 'nearby') {
      return [...base].sort((a, b) => {
        const distA = getDistanceTo(a.coordinates) ?? Number.MAX_SAFE_INTEGER;
        const distB = getDistanceTo(b.coordinates) ?? Number.MAX_SAFE_INTEGER;
        return distA - distB;
      });
    }

    return base;
  }, [incidents, selectedCategory, feedMode, getDistanceTo]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 500);
  }, []);

  const handleUpvote = useCallback(
    (incidentId: string) => {
      if (!isAuthenticated) {
        setAuthSheetVisible(true);
        return;
      }

      setUpvotedIncidentIds((prev) => {
        const next = new Set(prev);
        const hasVoted = next.has(incidentId);

        if (hasVoted) {
          next.delete(incidentId);
        } else {
          next.add(incidentId);
        }

        setIncidents((currentList) =>
          currentList.map((item) => {
            if (item.id === incidentId) {
              return {
                ...item,
                confirmationsCount: hasVoted
                  ? Math.max(0, item.confirmationsCount - 1)
                  : item.confirmationsCount + 1,
              };
            }
            return item;
          })
        );

        return next;
      });
    },
    [isAuthenticated]
  );

  const handleOpenMap = useCallback(
    (incident: IncidentItem) => {
      router.push({
        pathname: '/(tabs)/map',
        params: { incidentId: incident.id },
      });
    },
    [router]
  );

  const renderItem = useCallback(
    ({ item }: { item: IncidentItem }) => {
      const rawDistance = getDistanceTo(item.coordinates);
      // Tampilkan jarak jalan kaki hanya bila pengguna berada di sekitar area kampus (≤ 2 km)
      const campusDistance =
        rawDistance != null && rawDistance <= 2000 ? rawDistance : null;
      const isUpvoted = upvotedIncidentIds.has(item.id);

      return (
        <IncidentFeedCard
          incident={item}
          distanceMeters={campusDistance}
          hasUpvoted={isUpvoted}
          onUpvote={handleUpvote}
          onOpenMap={handleOpenMap}
          onPressDetails={setDetailIncident}
        />
      );
    },
    [getDistanceTo, upvotedIncidentIds, handleUpvote, handleOpenMap]
  );

  return (
    <View style={styles.container}>
      {/* 1. Top Navigation Bar Minimalis */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
        <Text style={styles.wordmark}>Mamori</Text>

        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filter kategori laporan"
            hitSlop={8}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            onPress={() => setFilterSheetVisible(true)}
          >
            <Ionicons name="options-outline" size={22} color={colors.textMain} />
            {selectedCategory !== 'all' && <View style={styles.activeFilterDot} />}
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

      {/* 2. Switcher 2-Tab Bersih ("Untuk Anda" | "Terdekat") */}
      <View style={styles.switcherRow}>
        <Pressable
          style={styles.switcherTab}
          onPress={() => setFeedMode('for_you')}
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
          style={styles.switcherTab}
          onPress={() => setFeedMode('nearby')}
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

      {/* Indikator tipis hanya saat pengguna mengaktifkan filter spesifik */}
      {selectedCategory !== 'all' && (
        <View style={styles.activeFilterBanner}>
          <Text style={styles.activeFilterText}>
            Menampilkan: {CATEGORY_METADATA[selectedCategory].label}
          </Text>
          <Pressable onPress={() => setSelectedCategory('all')} hitSlop={8}>
            <Text style={styles.resetFilterText}>Reset</Text>
          </Pressable>
        </View>
      )}

      {/* 3. Full-Bleed Timeline */}
      <FlatList
        data={displayedIncidents}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-done-outline" size={32} color={colors.textLight} />
            <Text style={styles.emptyTitle}>Belum ada laporan pada filter ini</Text>
            <Pressable
              style={styles.emptyResetBtn}
              onPress={() => setSelectedCategory('all')}
            >
              <Text style={styles.emptyResetText}>Tampilkan Semua Laporan</Text>
            </Pressable>
          </View>
        }
      />

      {/* 4. Bottom Sheet Filter Minimalis (Tersembunyi secara default) */}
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
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Filter Topik Laporan</Text>
              {selectedCategory !== 'all' && (
                <Pressable
                  onPress={() => {
                    setSelectedCategory('all');
                    setFilterSheetVisible(false);
                  }}
                >
                  <Text style={styles.resetFilterText}>Atur Ulang</Text>
                </Pressable>
              )}
            </View>

            {FILTER_OPTIONS.map((opt) => {
              const active = selectedCategory === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  style={styles.filterOptionRow}
                  onPress={() => {
                    setSelectedCategory(opt.key);
                    setFilterSheetVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.filterOptionLabel,
                      active && styles.filterOptionLabelActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {active && (
                    <Ionicons name="checkmark" size={18} color={colors.primary} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* 5. Bottom Sheet Detail & Progres Tindak Lanjut */}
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
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}
            >
              <View style={styles.sheetHandle} />
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.detailMetaRow}>
                  <Text style={styles.detailCategory}>
                    {CATEGORY_METADATA[detailIncident.category].label} •{' '}
                    {detailIncident.locationLabel || 'Area Kampus'}
                  </Text>
                  <Text
                    style={[
                      styles.detailStatusText,
                      { color: STATUS_METADATA[detailIncident.status].color },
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

      {/* 6. Auth Sheet untuk Deferred Login */}
      <AuthSheet
        visible={authSheetVisible}
        onClose={() => setAuthSheetVisible(false)}
        title="Masuk untuk Konfirmasi"
        subtitle="Konfirmasi 'Masih ada' memerlukan akun sivitas kampus agar prioritas penanganan tercatat secara valid."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: 10,
    backgroundColor: colors.surface,
  },
  wordmark: {
    fontSize: 23,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    letterSpacing: -0.6,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconBtn: {
    position: 'relative',
    padding: 2,
  },
  activeFilterDot: {
    position: 'absolute',
    top: 1,
    right: 0,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.verified,
  },
  alertBadgeDot: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.danger,
  },
  switcherRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  switcherTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    position: 'relative',
  },
  switcherText: {
    fontSize: 14,
    fontWeight: typography.weight.medium,
    color: colors.textMuted,
  },
  switcherTextActive: {
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  switcherIndicator: {
    position: 'absolute',
    bottom: 0,
    height: 2,
    width: '48%',
    backgroundColor: colors.primary,
  },
  activeFilterBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    backgroundColor: colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  activeFilterText: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: typography.weight.medium,
  },
  resetFilterText: {
    fontSize: 12,
    color: colors.verified,
    fontWeight: typography.weight.semibold,
  },
  feedContent: {
    paddingBottom: 32,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: spacing.xl,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 14,
    color: colors.textMuted,
  },
  emptyResetBtn: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyResetText: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    flex: 1,
  },
  sheetCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderDark,
    marginBottom: 14,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
  },
  filterOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  filterOptionLabel: {
    fontSize: 14,
    color: colors.textBody,
  },
  filterOptionLabelActive: {
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  detailSheetCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    maxHeight: '78%',
  },
  detailMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailCategory: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: typography.weight.medium,
  },
  detailStatusText: {
    fontSize: 12,
    fontWeight: typography.weight.semibold,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    lineHeight: 24,
    marginBottom: 8,
  },
  detailBody: {
    fontSize: 14,
    color: colors.textBody,
    lineHeight: 21,
    marginBottom: 16,
  },
  detailStatsBox: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.hairline,
    paddingVertical: 12,
    marginBottom: 18,
  },
  detailStatItem: {
    flex: 1,
  },
  detailStatLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 2,
  },
  detailStatValue: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  detailActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  detailSecondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailSecondaryText: {
    fontSize: 14,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  detailPrimaryBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  detailPrimaryText: {
    fontSize: 14,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  pressed: {
    opacity: 0.65,
  },
});
