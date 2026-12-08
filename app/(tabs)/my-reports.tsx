import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/my-reports.style';
import { useAuth } from '../../hooks/useAuth';
import { useMamoriStore } from '../../stores/useMamoriStore';
import {
  CATEGORY_METADATA,
  STATUS_METADATA,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import type {
  IncidentCategory,
  IncidentItem,
  IncidentStatus,
} from '../../lib/types/incident.types';
import { AuthSheet } from '../../components/auth/AuthSheet';
import { SyncAndOfflineBanner } from '../../components/common/SyncAndOfflineBanner';
import { ReportSkeletonList } from '../../components/common/SkeletonLoader';

/**
 * Tab 4: Aktivitas Laporan Saya & Antrean Draf Offline Terhubung ke Zustand Store
 */
export default function MyReportsScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { feedMaxWidth, isWideScreen, isLandscape, isCompactHeight } =
    useResponsiveLayout();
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
  const syncPendingDrafts = useMamoriStore((s) => s.syncPendingDrafts);

  useEffect(() => {
    reloadDrafts();
  }, [reloadDrafts]);

  const handleDeleteDraft = (draftId: string) => {
    Alert.alert(
      'Hapus Draf?',
      'Draf ini akan dihapus permanen dari penyimpanan lokal perangkat.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            await removeOfflineDraft(draftId);
          },
        },
      ]
    );
  };

  const handleManualSyncAll = async () => {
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
    await syncPendingDrafts({ reporterName: profile?.name });
  };

  const mySubmittedReports: IncidentItem[] =
    isAuthenticated && user
      ? incidents.filter((item) => item.reporterId === user.id)
      : [];

  const isSyncing = syncBanner.status === 'syncing';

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
              paddingTop: isCompactHeight ? Math.max(insets.top, 6) + 2 : Math.max(insets.top, 12) + 4,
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
              reloadDrafts();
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
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const statusMeta = STATUS_METADATA[item.status];
              const statusPalette = resolveBadgePalette(statusMeta, isDark);
              const catMeta = CATEGORY_METADATA[item.category];

              return (
                <View style={[styles.itemRow, { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' }]}>
                  <View style={styles.itemHeaderWithMedia}>
                    <View style={styles.itemThumbWrap}>
                      {item.photoUrl ? (
                        <Image
                          source={{ uri: item.photoUrl }}
                          style={styles.itemThumbImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <Ionicons
                          name="camera-outline"
                          size={22}
                          color={colors.textLight}
                        />
                      )}
                    </View>

                    <View style={styles.itemHeaderBody}>
                      <View style={styles.itemTopMeta}>
                        <Text style={styles.itemCategory} numberOfLines={1}>
                          {catMeta.label} • {item.locationLabel || 'UMM Kampus 3'}
                        </Text>
                        <View
                          style={[
                            styles.statusPill,
                            { backgroundColor: statusPalette.bgColor },
                          ]}
                        >
                          <Text
                            style={[styles.statusPillText, { color: statusPalette.color }]}
                          >
                            {statusMeta.label}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.itemTitle} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <Text style={styles.itemDesc} numberOfLines={2}>
                        {item.description}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.timelineTrack}>
                    {(
                      [
                        'dilaporkan',
                        'terverifikasi',
                        'diteruskan',
                        'dikerjakan',
                        'selesai',
                      ] as IncidentStatus[]
                    ).map((stepKey, idx) => {
                      const reached =
                        STATUS_METADATA[stepKey].stepOrder <= statusMeta.stepOrder;
                      return (
                        <React.Fragment key={stepKey}>
                          <View
                            style={[
                              styles.stepDot,
                              reached && styles.stepDotReached,
                            ]}
                          />
                          {idx < 4 && (
                            <View
                              style={[
                                styles.stepBar,
                                reached && styles.stepBarReached,
                              ]}
                            />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </View>

                  <View style={styles.itemFooter}>
                    <Text style={styles.footerMeta}>
                      {new Date(item.createdAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </Text>
                    <Text style={styles.footerMetaStrong}>
                      ▲ {item.confirmationsCount} konfirmasi
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )
      ) : (
        <FlatList
          data={drafts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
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
          renderItem={({ item }) => {
            const cat = (
              item.category === 'risiko-bencana' ? 'bencana' : item.category
            ) as IncidentCategory;
            const catMeta = CATEGORY_METADATA[cat] || CATEGORY_METADATA.lainnya;

            return (
              <View style={[styles.itemRow, { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' }]}>
                <View style={styles.itemTopMeta}>
                  <Text style={styles.itemCategory}>
                    {catMeta.label} • Antrean Auto-Sync
                  </Text>
                  <Text style={styles.footerMeta}>
                    {new Date(item.createdAt).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>

                <Text style={styles.itemTitle} numberOfLines={2}>
                  {item.description}
                </Text>
                <Text style={styles.coordsMono}>
                  GPS: {item.coords.latitude.toFixed(5)},{' '}
                  {item.coords.longitude.toFixed(5)}
                </Text>

                <View style={styles.draftActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus draf ${catMeta.label}`}
                    style={styles.deleteBtn}
                    onPress={() => handleDeleteDraft(item.id)}
                  >
                    <Text style={styles.deleteBtnText}>Hapus</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Sinkronkan draf laporan"
                    accessibilityState={{ disabled: isSyncing }}
                    disabled={isSyncing}
                    style={styles.syncBtn}
                    onPress={handleManualSyncAll}
                  >
                    {isSyncing ? (
                      <ActivityIndicator size="small" color={colors.textInverse} />
                    ) : (
                      <>
                        <Ionicons
                          name="arrow-up-outline"
                          size={15}
                          color={colors.textInverse}
                        />
                        <Text style={styles.syncBtnText}>
                          {isOnline ? 'Sinkronkan Sekarang' : 'Menunggu Sinyal'}
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </View>
            );
          }}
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
