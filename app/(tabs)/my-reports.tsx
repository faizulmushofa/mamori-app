import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/my-reports.style';
import { useAuth } from '../../hooks/useAuth';
import { useMamoriStore } from '../../stores/useMamoriStore';
import { REPORTS_FLATLIST_PERF_CONFIG } from '../../lib/actions/performance.actions';
import type { IncidentItem } from '../../lib/types/incident.types';
import type { ReportDraft } from '../../lib/types/storage.types';
import { AuthSheet } from '../../components/auth/AuthSheet';
import { SyncAndOfflineBanner } from '../../components/common/SyncAndOfflineBanner';
import { ReportSkeletonList } from '../../components/common/SkeletonLoader';
import { SubmittedReportCard } from '../../components/reports/SubmittedReportCard';
import { OfflineDraftCard } from '../../components/reports/OfflineDraftCard';

const extractIncidentKey = (item: IncidentItem) => item.id;
const extractDraftKey = (item: ReportDraft) => item.id;

/**
 * Tab 4: Aktivitas Laporan Saya & Antrean Draf Offline Terhubung ke Zustand Store
 */
export default function MyReportsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { feedMaxWidth, isLandscape, isCompactHeight } = useResponsiveLayout();
  const { isAuthenticated, user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'submitted' | 'drafts'>('submitted');
  const [authSheetVisible, setAuthSheetVisible] = useState<boolean>(false);

  const incidents = useMamoriStore((s) => s.incidents);
  const drafts = useMamoriStore((s) => s.drafts);
  const isLoadingDrafts = useMamoriStore((s) => s.isLoadingDrafts);
  const isOnline = useMamoriStore((s) => s.isOnline);
  const syncBanner = useMamoriStore((s) => s.syncBanner);
  const reloadDrafts = useMamoriStore((s) => s.reloadDrafts);
  const removeOfflineDraft = useMamoriStore((s) => s.removeOfflineDraft);
  const deleteIncident = useMamoriStore((s) => s.deleteIncident);
  const syncPendingDrafts = useMamoriStore((s) => s.syncPendingDrafts);

  useEffect(() => {
    reloadDrafts().catch(() => {
      // Cache draf lokal ditangani secara graceful oleh store
    });
  }, [reloadDrafts]);

  const handleDeleteDraft = useCallback(
    (draftId: string) => {
      Alert.alert(
        'Hapus Draf?',
        'Draf ini akan dihapus permanen dari penyimpanan lokal perangkat.',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hapus',
            style: 'destructive',
            onPress: async () => {
              try {
                await removeOfflineDraft(draftId);
              } catch (err) {
                Alert.alert(
                  'Gagal Menghapus Draf',
                  err instanceof Error
                    ? err.message
                    : 'Tidak dapat menghapus berkas draf dari penyimpanan lokal.'
                );
              }
            },
          },
        ]
      );
    },
    [removeOfflineDraft]
  );

  const handleDeleteIncident = useCallback(
    (incidentId: string) => {
      Alert.alert(
        'Hapus Postingan?',
        'Laporan ini beserta foto dan komentarnya akan dihapus permanen.',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hapus',
            style: 'destructive',
            onPress: async () => {
              const res = await deleteIncident(incidentId);
              if (!res.ok) {
                Alert.alert(
                  'Gagal Menghapus Postingan',
                  res.errorMessage || 'Periksa kembali koneksi internet Anda.'
                );
              }
            },
          },
        ]
      );
    },
    [deleteIncident]
  );

  const reporterName = profile?.name;

  const handleManualSyncAll = useCallback(async () => {
    if (!isAuthenticated) {
      setAuthSheetVisible(true);
      return;
    }
    if (!isOnline) {
      Alert.alert(
        'Sedang Offline',
        'Draf akan otomatis disinkronkan di background begitu koneksi kembali aktif.'
      );
      return;
    }
    try {
      await syncPendingDrafts({ reporterName });
    } catch (err) {
      Alert.alert(
        'Sinkronisasi Belum Berhasil',
        err instanceof Error
          ? err.message
          : 'Sebagian draf tetap aman di perangkat dan akan dicoba kembali otomatis.'
      );
    }
  }, [isAuthenticated, isOnline, syncPendingDrafts, reporterName]);

  const mySubmittedReports = useMemo<IncidentItem[]>(
    () =>
      isAuthenticated && user
        ? incidents.filter((item) => item.reporterId === user.id)
        : [],
    [incidents, isAuthenticated, user]
  );

  const isSyncing = syncBanner.status === 'syncing';

  const handleOpenPost = useCallback(
    (incidentId: string) => {
      router.push({
        pathname: '/(tabs)',
        params: { incidentId, focusTs: String(Date.now()) },
      });
    },
    [router]
  );

  const renderSubmittedItem = useCallback(
    ({ item }: { item: IncidentItem }) => (
      <SubmittedReportCard
        item={item}
        maxWidth={feedMaxWidth}
        onPress={handleOpenPost}
        onDelete={handleDeleteIncident}
      />
    ),
    [feedMaxWidth, handleOpenPost, handleDeleteIncident]
  );

  const renderDraftItem = useCallback(
    ({ item }: { item: ReportDraft }) => (
      <OfflineDraftCard
        item={item}
        maxWidth={feedMaxWidth}
        isOnline={isOnline}
        isSyncing={isSyncing}
        onDelete={handleDeleteDraft}
        onSyncAll={handleManualSyncAll}
      />
    ),
    [feedMaxWidth, isOnline, isSyncing, handleDeleteDraft, handleManualSyncAll]
  );

  return (
    <View
      style={[
        styles.container,
        isLandscape && { paddingLeft: insets.left, paddingRight: insets.right },
      ]}
    >
      <View style={styles.headerSurface}>
        <View
          style={[
            styles.header,
            {
              paddingTop: isCompactHeight
                ? Math.max(insets.top, 6) + 2
                : Math.max(insets.top, 12) + 4,
              paddingBottom: isCompactHeight ? 6 : 10,
            },
          ]}
        >
          <Text
            style={[
              styles.headerTitle,
              { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
            ]}
          >
            Aktivitas
          </Text>
        </View>

        <SyncAndOfflineBanner />

        <View
          style={[
            styles.switcherRow,
            { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel="Laporan terkirim"
            accessibilityState={{ selected: activeTab === 'submitted' }}
            style={styles.switcherTab}
            onPress={() => setActiveTab('submitted')}
          >
            <Text
              style={[
                styles.switcherText,
                activeTab === 'submitted' && styles.switcherTextActive,
              ]}
            >
              Terkirim ({mySubmittedReports.length})
            </Text>
            {activeTab === 'submitted' && <View style={styles.switcherIndicator} />}
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityLabel="Draf tersimpan"
            accessibilityState={{ selected: activeTab === 'drafts' }}
            style={styles.switcherTab}
            onPress={() => {
              setActiveTab('drafts');
              reloadDrafts().catch(() => {});
            }}
          >
            <Text
              style={[
                styles.switcherText,
                activeTab === 'drafts' && styles.switcherTextActive,
              ]}
            >
              Draf ({drafts.length})
            </Text>
            {activeTab === 'drafts' && <View style={styles.switcherIndicator} />}
          </Pressable>
        </View>
      </View>

      {activeTab === 'submitted' ? (
        !isAuthenticated ? (
          <View style={styles.emptyCenter}>
            <Ionicons name="lock-closed-outline" size={32} color={colors.textLight} />
            <Text style={styles.emptyTitle}>Pantau Status Penanganan</Text>
            <Text style={styles.emptySubtitle}>
              Masuk ke akun sivitas UMM untuk melacak progres verifikasi hingga
              perbaikan selesai secara real-time.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Masuk ke akun MAMORI"
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              onPress={() => setAuthSheetVisible(true)}
            >
              <Text style={styles.primaryBtnText}>Masuk ke Akun</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={mySubmittedReports}
            keyExtractor={extractIncidentKey}
            renderItem={renderSubmittedItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            initialNumToRender={REPORTS_FLATLIST_PERF_CONFIG.initialNumToRender}
            maxToRenderPerBatch={REPORTS_FLATLIST_PERF_CONFIG.maxToRenderPerBatch}
            windowSize={REPORTS_FLATLIST_PERF_CONFIG.windowSize}
            updateCellsBatchingPeriod={
              REPORTS_FLATLIST_PERF_CONFIG.updateCellsBatchingPeriod
            }
            removeClippedSubviews={Platform.OS === 'android'}
            ListEmptyComponent={
              <View style={styles.emptyCenter}>
                <Ionicons
                  name="document-text-outline"
                  size={32}
                  color={colors.textLight}
                />
                <Text style={styles.emptyTitle}>Belum Ada Laporan Terkirim</Text>
                <Text style={styles.emptySubtitle}>
                  Laporan fasilitas atau risiko K3 yang Anda publikasikan akan
                  muncul di sini lengkap dengan progres penanganannya.
                </Text>
              </View>
            }
          />
        )
      ) : (
        <FlatList
          data={drafts}
          keyExtractor={extractDraftKey}
          renderItem={renderDraftItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={REPORTS_FLATLIST_PERF_CONFIG.initialNumToRender}
          maxToRenderPerBatch={REPORTS_FLATLIST_PERF_CONFIG.maxToRenderPerBatch}
          windowSize={REPORTS_FLATLIST_PERF_CONFIG.windowSize}
          updateCellsBatchingPeriod={
            REPORTS_FLATLIST_PERF_CONFIG.updateCellsBatchingPeriod
          }
          removeClippedSubviews={Platform.OS === 'android'}
          ListEmptyComponent={
            isLoadingDrafts ? (
              <ReportSkeletonList count={3} />
            ) : (
              <View style={styles.emptyCenter}>
                <Ionicons name="bookmark-outline" size={32} color={colors.textLight} />
                <Text style={styles.emptyTitle}>Belum Ada Draf Tersimpan</Text>
                <Text style={styles.emptySubtitle}>
                  Laporan yang disimpan saat sinyal putus akan tersimpan di sini
                  dan otomatis diunggah begitu koneksi kembali pulih.
                </Text>
              </View>
            )
          }
        />
      )}

      <AuthSheet
        visible={authSheetVisible}
        onClose={() => setAuthSheetVisible(false)}
        title="Masuk untuk Sinkronisasi"
        subtitle="Hubungkan akun sivitas UMM Anda untuk mengirim draf offline dan memantau tindak lanjut."
      />
    </View>
  );
}
