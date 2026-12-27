import React, { memo, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/feed.style';
import {
  CATEGORY_METADATA,
  STATUS_METADATA,
  formatClockTime,
  formatDateWithClock,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import { formatDistance } from '../../lib/actions/geo.actions';
import {
  addIncidentCommentRemote,
  deleteIncidentCommentRemote,
  fetchIncidentComments,
  type IncidentCommentItem,
} from '../../lib/actions/incident.actions';
import type { IncidentItem, IncidentStatus } from '../../lib/types/incident.types';

export interface IncidentDetailSheetProps {
  incident: IncidentItem | null;
  distanceMeters: number | null;
  currentUserId?: string;
  hasUpvoted?: boolean;
  isOwnReport?: boolean;
  hasResolvedVote?: boolean;
  isStaffOrAdmin?: boolean;
  isAdmin?: boolean;
  onClose: () => void;
  onOpenMap: (incident: IncidentItem) => void;
  onPressAuthor?: (userId: string) => void;
  onAddPhoto?: (incident: IncidentItem, mode: 'evidence' | 'resolution') => void;
  onVoteStillThere?: (incidentId: string) => void;
  onVoteResolved?: (incidentId: string) => void;
  onStaffStatusChange?: (incidentId: string, status: IncidentStatus) => void;
  onDeleteIncident?: (incidentId: string) => void;
  onRequireAuth?: () => void;
  onCommentsCountDelta?: (incidentId: string, delta: number) => void;
}

export const IncidentDetailSheet = memo<IncidentDetailSheetProps>(
  function IncidentDetailSheet({
    incident,
    distanceMeters,
    currentUserId,
    hasUpvoted = false,
    isOwnReport = false,
    hasResolvedVote = false,
    isStaffOrAdmin = false,
    isAdmin = false,
    onClose,
    onOpenMap,
    onPressAuthor,
    onAddPhoto,
    onVoteStillThere,
    onVoteResolved,
    onStaffStatusChange,
    onDeleteIncident,
    onRequireAuth,
    onCommentsCountDelta,
  }) {
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();
    const styles = useThemedStyles(createStyles);
    const { modalMaxWidth } = useResponsiveLayout();
    const [comments, setComments] = useState<IncidentCommentItem[]>([]);
    const [loadingComments, setLoadingComments] = useState(false);
    const [commentDraft, setCommentDraft] = useState('');
    const [sendingComment, setSendingComment] = useState(false);

    const activeIncidentId = incident?.id ?? null;

    useEffect(() => {
      let active = true;
      if (!activeIncidentId) {
        setComments([]);
        setCommentDraft('');
        return;
      }
      setLoadingComments(true);
      fetchIncidentComments(activeIncidentId)
        .then((rows) => {
          if (active) setComments(rows);
        })
        .finally(() => {
          if (active) setLoadingComments(false);
        });
      return () => {
        active = false;
      };
    }, [activeIncidentId]);

    const handleSendComment = useCallback(async () => {
      if (!incident) return;
      if (!currentUserId) {
        onRequireAuth?.();
        return;
      }
      const trimmed = commentDraft.trim();
      if (!trimmed || sendingComment) return;

      setSendingComment(true);
      try {
        const res = await addIncidentCommentRemote({
          incidentId: incident.id,
          userId: currentUserId,
          body: trimmed,
        });
        if (!res.ok || !res.comment) {
          Alert.alert(
            'Gagal Mengirim Komentar',
            res.errorMessage || 'Periksa koneksi Anda lalu coba lagi.'
          );
          return;
        }
        setComments((prev) => [...prev, res.comment!]);
        setCommentDraft('');
        onCommentsCountDelta?.(incident.id, 1);
      } finally {
        setSendingComment(false);
      }
    }, [commentDraft, currentUserId, incident, onCommentsCountDelta, onRequireAuth, sendingComment]);

    const handleDeleteComment = useCallback(
      (commentId: string) => {
        if (!incident) return;
        Alert.alert('Hapus Komentar', 'Hapus komentar ini?', [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hapus',
            style: 'destructive',
            onPress: async () => {
              const res = await deleteIncidentCommentRemote(commentId);
              if (!res.ok) {
                Alert.alert('Gagal', res.errorMessage || 'Tidak dapat menghapus komentar.');
                return;
              }
              setComments((prev) => prev.filter((c) => c.id !== commentId));
              onCommentsCountDelta?.(incident.id, -1);
            },
          },
        ]);
      },
      [incident, onCommentsCountDelta]
    );

    const canDeletePost = Boolean(
      incident && onDeleteIncident && (isOwnReport || isAdmin)
    );

    const photos =
      incident?.photos && incident.photos.length > 0
        ? incident.photos
        : incident?.photoUrl
        ? [
            {
              id: 'primary',
              url: incident.photoUrl,
              photoType: 'evidence' as const,
              uploadedBy: incident.reporterId || '',
              uploaderName: incident.reporterName,
              uploadedAt: incident.createdAt,
            },
          ]
        : [];

    const verifyTarget = incident?.verifyTarget ?? 3;
    const resolveTarget = incident?.resolveTarget ?? 2;
    const resolveVotes = incident?.resolveVotesCount ?? 0;
    const isResolved = incident?.status === 'selesai';

    return (
      <Modal
        visible={incident !== null}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={styles.sheetBackdrop} onPress={onClose} />
          {incident && (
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
                    {CATEGORY_METADATA[incident.category].label} •{' '}
                    {incident.locationLabel || 'UMM Kampus 3'}
                  </Text>
                  <Text
                    style={[
                      styles.detailStatusText,
                      {
                        color: resolveBadgePalette(
                          STATUS_METADATA[incident.status],
                          isDark
                        ).color,
                      },
                    ]}
                  >
                    {STATUS_METADATA[incident.status].label}
                  </Text>
                </View>

                <Text style={styles.detailTitle}>{incident.title}</Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.textMuted,
                    marginBottom: 8,
                  }}
                >
                  Diunggah {formatDateWithClock(incident.createdAt)}
                </Text>
                <Text style={styles.detailBody}>{incident.description}</Text>

                {photos.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
                  >
                    {photos.map((photo) => (
                      <View
                        key={photo.id}
                        style={{
                          width: 190,
                          borderRadius: 12,
                          overflow: 'hidden',
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceSubtle,
                        }}
                      >
                        <Image
                          source={{ uri: photo.url }}
                          style={{ width: '100%', height: 120 }}
                          resizeMode="cover"
                        />
                        <View style={{ padding: 8, gap: 2 }}>
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: '700',
                              color:
                                photo.photoType === 'resolution'
                                  ? colors.success
                                  : colors.textMain,
                            }}
                          >
                            {photo.photoType === 'resolution'
                              ? 'Foto Bukti Selesai'
                              : 'Foto Bukti Masalah'}
                          </Text>
                          <Text
                            style={{ fontSize: 11, color: colors.textMuted }}
                            numberOfLines={1}
                          >
                            Oleh {photo.uploaderName}
                            {photo.uploadedAt
                              ? ` · ${formatClockTime(photo.uploadedAt)}`
                              : ''}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                )}

                <View style={styles.detailStatsBox}>
                  <Pressable
                    style={styles.detailStatItem}
                    disabled={!incident.reporterId || !onPressAuthor}
                    onPress={() => {
                      if (incident.reporterId && onPressAuthor) {
                        onClose();
                        onPressAuthor(incident.reporterId);
                      }
                    }}
                  >
                    <Text style={styles.detailStatLabel}>Pelapor</Text>
                    <Text style={styles.detailStatValue} numberOfLines={1}>
                      {incident.reporterName}
                    </Text>
                  </Pressable>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatLabel}>Jarak</Text>
                    <Text style={styles.detailStatValue}>
                      {formatDistance(distanceMeters)}
                    </Text>
                  </View>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatLabel}>Masih Ada</Text>
                    <Text style={styles.detailStatValue}>
                      {incident.confirmationsCount}/{verifyTarget}
                    </Text>
                  </View>
                </View>

                {!isResolved && (
                  <View
                    style={{
                      marginBottom: 14,
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: colors.surfaceSubtle,
                      borderWidth: 1,
                      borderColor: colors.border,
                      gap: 10,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMain }}>
                      Kontribusi Komunitas Sivitas
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      Progres selesai publik: {resolveVotes}/{resolveTarget} suara
                      {incident.hasResolutionPhoto
                        ? ' · Foto bukti selesai ✓'
                        : ' · Belum ada foto bukti selesai'}
                    </Text>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {onVoteStillThere && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => onVoteStillThere(incident.id)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor:
                              hasUpvoted || isOwnReport
                                ? colors.danger
                                : colors.border,
                            backgroundColor:
                              hasUpvoted || isOwnReport
                                ? colors.surface
                                : colors.surfaceSubtle,
                          }}
                        >
                          <Ionicons
                            name={
                              hasUpvoted || isOwnReport
                                ? 'arrow-up-circle'
                                : 'arrow-up-circle-outline'
                            }
                            size={15}
                            color={
                              hasUpvoted || isOwnReport
                                ? colors.danger
                                : colors.textMain
                            }
                          />
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: '600',
                              color:
                                hasUpvoted || isOwnReport
                                  ? colors.danger
                                  : colors.textMain,
                            }}
                          >
                            Masih Ada ({incident.confirmationsCount}/{verifyTarget})
                          </Text>
                        </Pressable>
                      )}

                      {onAddPhoto && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            const target = incident;
                            onClose();
                            onAddPhoto(target, 'evidence');
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: colors.border,
                            backgroundColor: colors.surface,
                          }}
                        >
                          <Ionicons name="camera-outline" size={14} color={colors.textMain} />
                          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMain }}>
                            Gabung Foto
                          </Text>
                        </Pressable>
                      )}

                      {onAddPhoto && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            const target = incident;
                            onClose();
                            onAddPhoto(target, 'resolution');
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            borderRadius: 10,
                            backgroundColor: colors.success,
                          }}
                        >
                          <Ionicons
                            name="checkmark-done-outline"
                            size={14}
                            color={colors.textOnAccent}
                          />
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: '600',
                              color: colors.textOnAccent,
                            }}
                          >
                            Sudah Selesai (+ Foto)
                          </Text>
                        </Pressable>
                      )}

                      {onVoteResolved && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => onVoteResolved(incident.id)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: hasResolvedVote ? colors.success : colors.border,
                            backgroundColor: hasResolvedVote
                              ? colors.surface
                              : colors.surfaceSubtle,
                          }}
                        >
                          <Ionicons
                            name={hasResolvedVote ? 'checkmark-circle' : 'checkmark-circle-outline'}
                            size={14}
                            color={hasResolvedVote ? colors.success : colors.textMain}
                          />
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: '600',
                              color: hasResolvedVote ? colors.success : colors.textMain,
                            }}
                          >
                            Suara Beres ({resolveVotes}/{resolveTarget})
                          </Text>
                        </Pressable>
                      )}
                    </View>

                    {isStaffOrAdmin && onStaffStatusChange && (
                      <View style={{ flexDirection: 'row', gap: 8, paddingTop: 4 }}>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => onStaffStatusChange(incident.id, 'dikerjakan')}
                          style={{
                            flex: 1,
                            paddingVertical: 8,
                            borderRadius: 10,
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: colors.border,
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMain }}>
                            Tandai Dikerjakan
                          </Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => onStaffStatusChange(incident.id, 'selesai')}
                          style={{
                            flex: 1,
                            paddingVertical: 8,
                            borderRadius: 10,
                            alignItems: 'center',
                            backgroundColor: colors.primary,
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textInverse }}>
                            Selesaikan (Staf)
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                )}

                {/* Bagian Komentar Komunitas */}
                <View
                  style={{
                    marginBottom: 14,
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: colors.surfaceSubtle,
                    borderWidth: 1,
                    borderColor: colors.border,
                    gap: 10,
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.textMain }}>
                    Komentar ({comments.length})
                  </Text>

                  {loadingComments ? (
                    <ActivityIndicator size="small" color={colors.textMuted} />
                  ) : comments.length === 0 ? (
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      Belum ada komentar. Jadilah yang pertama memberi info terbaru.
                    </Text>
                  ) : (
                    <View style={{ gap: 8 }}>
                      {comments.map((c) => {
                        const canDeleteComment = Boolean(
                          currentUserId && (c.userId === currentUserId || isAdmin)
                        );
                        return (
                          <View
                            key={c.id}
                            style={{
                              padding: 9,
                              borderRadius: 10,
                              backgroundColor: colors.surface,
                              borderWidth: 1,
                              borderColor: colors.hairline,
                              gap: 3,
                            }}
                          >
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                              }}
                            >
                              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMain }}>
                                {c.userName} ·{' '}
                                <Text style={{ fontWeight: '400', color: colors.textMuted }}>
                                  {formatClockTime(c.createdAt)}
                                </Text>
                              </Text>
                              {canDeleteComment && (
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel="Hapus komentar"
                                  hitSlop={8}
                                  onPress={() => handleDeleteComment(c.id)}
                                >
                                  <Ionicons
                                    name="trash-outline"
                                    size={14}
                                    color={colors.danger}
                                  />
                                </Pressable>
                              )}
                            </View>
                            <Text style={{ fontSize: 12.5, color: colors.textBody, lineHeight: 18 }}>
                              {c.body}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  )}

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TextInput
                      placeholder={
                        currentUserId
                          ? 'Tulis komentar atau update kondisi...'
                          : 'Masuk untuk menulis komentar...'
                      }
                      placeholderTextColor={colors.textLight}
                      value={commentDraft}
                      onChangeText={setCommentDraft}
                      maxLength={500}
                      style={{
                        flex: 1,
                        minHeight: 38,
                        maxHeight: 90,
                        borderRadius: 10,
                        paddingHorizontal: 11,
                        paddingVertical: 8,
                        backgroundColor: colors.surface,
                        borderWidth: 1,
                        borderColor: colors.border,
                        color: colors.textMain,
                        fontSize: 12.5,
                      }}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Kirim komentar"
                      disabled={sendingComment}
                      onPress={() => void handleSendComment()}
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 10,
                        backgroundColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: sendingComment ? 0.6 : 1,
                      }}
                    >
                      {sendingComment ? (
                        <ActivityIndicator size="small" color={colors.textInverse} />
                      ) : (
                        <Ionicons name="send" size={16} color={colors.textInverse} />
                      )}
                    </Pressable>
                  </View>
                </View>

                {canDeletePost && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Hapus postingan"
                    onPress={() => {
                      const targetId = incident.id;
                      onDeleteIncident?.(targetId);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      paddingVertical: 10,
                      marginBottom: 10,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.danger,
                      backgroundColor: colors.surface,
                    }}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.danger }}>
                      Hapus Postingan
                    </Text>
                  </Pressable>
                )}

                <View style={styles.detailActionsRow}>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.detailSecondaryBtn}
                    onPress={onClose}
                  >
                    <Text style={styles.detailSecondaryText}>Tutup</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.detailPrimaryBtn}
                    onPress={() => {
                      const target = incident;
                      onClose();
                      onOpenMap(target);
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
    );
  }
);
