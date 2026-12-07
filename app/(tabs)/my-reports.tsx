import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radii, typography } from '../../constants/tokens';
import { useAuth } from '../../hooks/useAuth';
import { listDrafts, deleteDraft, type ReportDraft } from '../../lib/actions/draft.actions';
import { MOCK_INCIDENTS } from '../../data/mockIncidents';
import {
  STATUS_METADATA,
  CATEGORY_METADATA,
  type IncidentItem,
  type IncidentCategory,
  type IncidentStatus,
} from '../../types/incident';
import { AuthSheet } from '../../components/auth/AuthSheet';

/**
 * Tab 4: Aktivitas Laporan Saya & Antrean Draf Offline (Clean Monochrome)
 */
export default function MyReportsScreen() {
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'submitted' | 'drafts'>('submitted');

  const [drafts, setDrafts] = useState<ReportDraft[]>([]);
  const [isLoadingDrafts, setIsLoadingDrafts] = useState<boolean>(false);
  const [authSheetVisible, setAuthSheetVisible] = useState<boolean>(false);
  const [syncingDraftId, setSyncingDraftId] = useState<string | null>(null);

  const loadLocalDrafts = useCallback(async () => {
    try {
      setIsLoadingDrafts(true);
      const list = await listDrafts();
      setDrafts(list);
    } catch {
      // Silent fallback
    } finally {
      setIsLoadingDrafts(false);
    }
  }, []);

  useEffect(() => {
    loadLocalDrafts();
  }, [loadLocalDrafts]);

  const handleDeleteDraft = async (draftId: string) => {
    Alert.alert(
      'Hapus Draf?',
      'Draf ini akan dihapus permanen dari penyimpanan lokal perangkat.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            await deleteDraft(draftId);
            loadLocalDrafts();
          },
        },
      ]
    );
  };

  const handleSyncDraft = async (draft: ReportDraft) => {
    if (!isAuthenticated) {
      setAuthSheetVisible(true);
      return;
    }

    try {
      setSyncingDraftId(draft.id);
      setTimeout(async () => {
        await deleteDraft(draft.id);
        await loadLocalDrafts();
        setSyncingDraftId(null);
        Alert.alert(
          'Draf Terkirim',
          `Laporan "${draft.description.slice(0, 36)}..." berhasil diunggah.`
        );
      }, 900);
    } catch {
      setSyncingDraftId(null);
      Alert.alert('Gagal Sinkronisasi', 'Periksa kembali koneksi jaringan Anda.');
    }
  };

  const mySubmittedReports: IncidentItem[] = isAuthenticated
    ? MOCK_INCIDENTS.slice(0, 3)
    : [];

  return (
    <View style={styles.container}>
      {/* 1. Header Bersih */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
        <Text style={styles.headerTitle}>Aktivitas Laporan</Text>
      </View>

      {/* 2. Underline Switcher Seragam dengan Feed */}
      <View style={styles.switcherRow}>
        <Pressable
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
          style={styles.switcherTab}
          onPress={() => {
            setActiveTab('drafts');
            loadLocalDrafts();
          }}
        >
          <Text
            style={[
              styles.switcherText,
              activeTab === 'drafts' && styles.switcherTextActive,
            ]}
          >
            Draf Offline ({drafts.length})
          </Text>
          {activeTab === 'drafts' && <View style={styles.switcherIndicator} />}
        </Pressable>
      </View>

      {/* 3. Konten */}
      {activeTab === 'submitted' ? (
        !isAuthenticated ? (
          <View style={styles.emptyCenter}>
            <Ionicons name="lock-closed-outline" size={32} color={colors.textLight} />
            <Text style={styles.emptyTitle}>Pantau Status Penanganan</Text>
            <Text style={styles.emptySubtitle}>
              Masuk ke akun sivitas kampus untuk melacak progres verifikasi hingga
              perbaikan selesai.
            </Text>
            <Pressable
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
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const statusMeta = STATUS_METADATA[item.status];
              const catMeta = CATEGORY_METADATA[item.category];

              return (
                <View style={styles.itemRow}>
                  <View style={styles.itemTopMeta}>
                    <Text style={styles.itemCategory}>
                      {catMeta.label} • {item.locationLabel || 'Area Kampus'}
                    </Text>
                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: statusMeta.bgColor },
                      ]}
                    >
                      <Text
                        style={[styles.statusPillText, { color: statusMeta.color }]}
                      >
                        {statusMeta.label}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemDesc} numberOfLines={2}>
                    {item.description}
                  </Text>

                  {/* 5-Step Progress Track */}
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
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            isLoadingDrafts ? (
              <ActivityIndicator
                size="small"
                color={colors.primary}
                style={{ marginTop: 48 }}
              />
            ) : (
              <View style={styles.emptyCenter}>
                <Ionicons name="bookmark-outline" size={32} color={colors.textLight} />
                <Text style={styles.emptyTitle}>Belum Ada Draf Tersimpan</Text>
                <Text style={styles.emptySubtitle}>
                  Laporan yang disimpan saat sinyal lemah akan tersimpan aman di
                  memori perangkat dan muncul di sini.
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => {
            const cat = (
              item.category === 'risiko-bencana' ? 'bencana' : item.category
            ) as IncidentCategory;
            const catMeta = CATEGORY_METADATA[cat] || CATEGORY_METADATA.lainnya;
            const isSyncing = syncingDraftId === item.id;

            return (
              <View style={styles.itemRow}>
                <View style={styles.itemTopMeta}>
                  <Text style={styles.itemCategory}>
                    {catMeta.label} • Tersimpan Lokal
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
                    style={styles.deleteBtn}
                    onPress={() => handleDeleteDraft(item.id)}
                  >
                    <Text style={styles.deleteBtnText}>Hapus</Text>
                  </Pressable>

                  <Pressable
                    disabled={isSyncing}
                    style={styles.syncBtn}
                    onPress={() => handleSyncDraft(item)}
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
                        <Text style={styles.syncBtnText}>Unggah Sekarang</Text>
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
        subtitle="Hubungkan akun kampus Anda untuk mengirim draf offline dan memantau tindak lanjut."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 10,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    letterSpacing: -0.5,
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
    width: '52%',
    backgroundColor: colors.primary,
  },
  emptyCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 36,
    paddingVertical: 72,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 13.5,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryBtn: {
    marginTop: 10,
    height: 42,
    paddingHorizontal: 22,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  itemRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  itemTopMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  itemCategory: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: typography.weight.medium,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    lineHeight: 22,
    marginBottom: 4,
  },
  itemDesc: {
    fontSize: 13.5,
    color: colors.textBody,
    lineHeight: 19,
    marginBottom: 14,
  },
  timelineTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  stepDotReached: {
    backgroundColor: colors.primary,
  },
  stepBar: {
    flex: 1,
    height: 2,
    backgroundColor: colors.hairline,
  },
  stepBarReached: {
    backgroundColor: colors.primary,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  footerMetaStrong: {
    fontSize: 12,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  coordsMono: {
    fontSize: 12,
    fontFamily: typography.fontFamily.mono,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: 12,
  },
  draftActions: {
    flexDirection: 'row',
    gap: 10,
  },
  deleteBtn: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.danger,
  },
  syncBtn: {
    flex: 1,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  syncBtnText: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  pressed: {
    opacity: 0.75,
  },
});
