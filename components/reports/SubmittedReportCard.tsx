import React, { memo, useState } from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/my-reports.style';
import {
  CATEGORY_METADATA,
  STATUS_METADATA,
  formatDateWithClock,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import type { IncidentItem, IncidentStatus } from '../../lib/types/incident.types';

const TIMELINE_STEPS: readonly IncidentStatus[] = [
  'dilaporkan',
  'terverifikasi',
  'dikerjakan',
  'selesai',
];

export interface SubmittedReportCardProps {
  item: IncidentItem;
  maxWidth: number;
  onPress?: (incidentId: string) => void;
  onDelete?: (incidentId: string) => void;
}

export const SubmittedReportCard = memo<SubmittedReportCardProps>(
  function SubmittedReportCard({ item, maxWidth, onPress, onDelete }) {
    const { colors, isDark } = useTheme();
    const styles = useThemedStyles(createStyles);
    const [thumbFailed, setThumbFailed] = useState(false);

    const statusMeta = STATUS_METADATA[item.status];
    const statusPalette = resolveBadgePalette(statusMeta, isDark);
    const catMeta = CATEGORY_METADATA[item.category];

    const verifyTarget = Math.max(1, item.verifyTarget ?? 3);
    const resolveTarget = Math.max(1, item.resolveTarget ?? 2);
    const resolveVotes = item.resolveVotesCount ?? 0;

    let progressRatio = 1;
    let progressText = 'Laporan telah selesai ditangani';
    let progressAccent = colors.success;
    let isAlmostComplete = false;

    if (item.status === 'dilaporkan') {
      progressRatio = Math.min(1, item.confirmationsCount / verifyTarget);
      const remaining = Math.max(0, verifyTarget - item.confirmationsCount);
      isAlmostComplete = remaining === 1;
      progressText =
        remaining === 1
          ? `Menuju Terverifikasi: ${item.confirmationsCount}/${verifyTarget} suara "Masih ada" · Butuh 1 lagi!`
          : `Menuju Terverifikasi: ${item.confirmationsCount}/${verifyTarget} suara "Masih ada"`;
      progressAccent = colors.primary;
    } else if (item.status !== 'selesai' && item.status !== 'ditolak') {
      progressRatio = Math.min(1, resolveVotes / resolveTarget);
      const remaining = Math.max(0, resolveTarget - resolveVotes);
      isAlmostComplete = remaining <= 1 && Boolean(item.hasResolutionPhoto);
      const photoNote = item.hasResolutionPhoto
        ? 'foto bukti ✓'
        : 'belum ada foto selesai';
      progressText = `Menuju Selesai: ${resolveVotes}/${resolveTarget} suara "Sudah beres" · ${photoNote}`;
      progressAccent = colors.verified;
    } else if (item.status === 'ditolak') {
      progressRatio = 1;
      progressText = 'Laporan ditutup / tidak valid';
      progressAccent = colors.danger;
    }

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Buka postingan ${item.title}`}
        onPress={() => onPress?.(item.id)}
        style={[
          styles.itemRow,
          { maxWidth, width: '100%', alignSelf: 'center' },
        ]}
      >
        <View style={styles.itemHeaderWithMedia}>
          <View style={styles.itemThumbWrap}>
            {item.photoUrl && !thumbFailed ? (
              <Image
                source={{ uri: item.photoUrl }}
                style={styles.itemThumbImg}
                resizeMode="cover"
                onError={() => setThumbFailed(true)}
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
          {TIMELINE_STEPS.map((stepKey, idx) => {
            const reached =
              STATUS_METADATA[stepKey].stepOrder <= statusMeta.stepOrder;
            return (
              <React.Fragment key={stepKey}>
                <View
                  style={[styles.stepDot, reached && styles.stepDotReached]}
                />
                {idx < TIMELINE_STEPS.length - 1 && (
                  <View
                    style={[styles.stepBar, reached && styles.stepBarReached]}
                  />
                )}
              </React.Fragment>
            );
          })}
        </View>

        <View style={{ marginTop: 8, gap: 5 }}>
          <View
            style={{
              height: 4,
              borderRadius: 999,
              backgroundColor: colors.surfaceSubtle,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${Math.round(progressRatio * 100)}%`,
                height: '100%',
                backgroundColor: progressAccent,
              }}
            />
          </View>
          <Text
            style={{
              fontSize: 11.5,
              color: isAlmostComplete ? colors.success : colors.textMuted,
              fontWeight: isAlmostComplete ? '600' : '400',
            }}
          >
            {progressText}
          </Text>
        </View>

        <View style={styles.itemFooter}>
          <Text style={styles.footerMeta}>
            {formatDateWithClock(item.createdAt)}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={styles.footerMetaStrong}>
              ▲ {item.confirmationsCount} · 💬 {item.commentsCount ?? 0} · {(item.photos?.length ?? (item.photoUrl ? 1 : 0))} foto
            </Text>
            {onDelete && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Hapus laporan ${item.title}`}
                hitSlop={8}
                onPress={(e) => {
                  e.stopPropagation();
                  onDelete(item.id);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: colors.danger,
                }}
              >
                <Ionicons name="trash-outline" size={12} color={colors.danger} />
                <Text style={{ fontSize: 11, fontWeight: '600', color: colors.danger }}>
                  Hapus
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </Pressable>
    );
  }
);
