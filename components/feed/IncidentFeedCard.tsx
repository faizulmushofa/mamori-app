import React, { memo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radii, typography } from '../../constants/tokens';
import {
  STATUS_METADATA,
  type IncidentItem,
} from '../../types/incident';
import { formatDistance } from '../../lib/actions/geo.actions';

interface IncidentFeedCardProps {
  incident: IncidentItem;
  distanceMeters: number | null;
  hasUpvoted?: boolean;
  onUpvote: (incidentId: string) => void;
  onOpenMap: (incident: IncidentItem) => void;
  onPressDetails?: (incident: IncidentItem) => void;
}

function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}j`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}h`;
  return new Date(isoString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

/**
 * Komponen Postingan Full-Bleed Bergaya Instagram x Quora (Clean Monochrome Editorial)
 * Tanpa kotak kaku berbingkai; mengutamakan tipografi tajam, foto proporsional 4:3,
 * dan baris aksi tipis bernuansa sosial-akademik.
 */
export const IncidentFeedCard = memo<IncidentFeedCardProps>(function IncidentFeedCard({
  incident,
  distanceMeters,
  hasUpvoted = false,
  onUpvote,
  onOpenMap,
  onPressDetails,
}) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const statusMeta = STATUS_METADATA[incident.status];

  const reporterInitials = incident.reporterName
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  const relativeTime = formatRelativeTime(incident.createdAt);
  const placeName = incident.locationLabel || 'Area Kampus';
  const subtitleLocation =
    distanceMeters != null
      ? `${placeName} • ${formatDistance(distanceMeters)} dari Anda`
      : placeName;

  return (
    <View style={styles.postContainer}>
      {/* 1. Header Penulis ala Instagram */}
      <View style={styles.authorHeader}>
        <View style={styles.authorLeft}>
          <View style={styles.avatarWrap}>
            {incident.reporterAvatarUrl && !avatarFailed ? (
              <Image
                source={{ uri: incident.reporterAvatarUrl }}
                style={styles.avatarImage}
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <Text style={styles.avatarInitials}>{reporterInitials}</Text>
            )}
          </View>

          <View style={styles.authorMeta}>
            <View style={styles.authorNameRow}>
              <Text style={styles.authorName} numberOfLines={1}>
                {incident.reporterName}
              </Text>
              {incident.verifiedBy === 'resmi' && (
                <Ionicons
                  name="checkmark-circle"
                  size={15}
                  color={colors.verified}
                />
              )}
              <Text style={styles.dotSeparator}>•</Text>
              <Text style={styles.timeText}>{relativeTime}</Text>
            </View>

            <Text style={styles.locationSubtext} numberOfLines={1}>
              {subtitleLocation}
            </Text>
          </View>
        </View>

        {/* Satu Status Pill Minimalis */}
        <View
          style={[
            styles.statusPill,
            { backgroundColor: statusMeta.bgColor },
          ]}
        >
          <Text style={[styles.statusPillText, { color: statusMeta.color }]}>
            {statusMeta.label}
          </Text>
        </View>
      </View>

      {/* 2. Blok Narasi Masalah ala Quora */}
      <Pressable
        onPress={() => {
          if (onPressDetails) onPressDetails(incident);
          else setExpanded((prev) => !prev);
        }}
        style={styles.narrativeBlock}
      >
        <Text style={styles.postTitle}>{incident.title}</Text>
        <Text
          style={styles.postDescription}
          numberOfLines={expanded ? undefined : 3}
        >
          {incident.description}
        </Text>
      </Pressable>

      {/* 3. Foto Bukti Full-Bleed 4:3 ala Instagram */}
      <Pressable
        onPress={() => onPressDetails?.(incident)}
        style={styles.mediaFrame}
      >
        {incident.photoUrl && !photoFailed ? (
          <Image
            source={{ uri: incident.photoUrl }}
            style={styles.mediaImage}
            resizeMode="cover"
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <View style={styles.mediaFallback}>
            <Ionicons name="camera-outline" size={28} color={colors.textLight} />
            <Text style={styles.mediaFallbackText}>
              Dokumentasi Lapangan Terlampir
            </Text>
          </View>
        )}

        {/* Indikator Darurat Jalur Evakuasi (Hanya jika relevan) */}
        {incident.evacuationBarrier && (
          <View style={styles.evacPill}>
            <Text style={styles.evacPillText}>Jalur Evakuasi</Text>
          </View>
        )}

        {/* Glass Pill Watermark GPS Minimalis di Kiri Bawah */}
        <View style={styles.gpsGlassPill}>
          <Ionicons name="location-outline" size={12} color={colors.textInverse} />
          <Text style={styles.gpsGlassText}>
            GPS Terverifikasi • {incident.coordinates.latitude.toFixed(4)},{' '}
            {incident.coordinates.longitude.toFixed(4)}
          </Text>
        </View>
      </Pressable>

      {/* 4. Baris Aksi Bersih (Quora Upvote + Diskusi + Lihat Peta) */}
      <View style={styles.actionBar}>
        <View style={styles.actionLeftGroup}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Konfirmasi masalah masih ada di lokasi"
            style={({ pressed }) => [
              styles.upvoteCapsule,
              hasUpvoted && styles.upvoteCapsuleActive,
              pressed && styles.pressedState,
            ]}
            onPress={() => onUpvote(incident.id)}
          >
            <Ionicons
              name="caret-up"
              size={14}
              color={hasUpvoted ? colors.textInverse : colors.textMain}
            />
            <Text
              style={[
                styles.upvoteLabel,
                hasUpvoted && styles.upvoteLabelActive,
              ]}
            >
              Masih ada
            </Text>
            <Text
              style={[
                styles.upvoteDivider,
                hasUpvoted && styles.upvoteLabelActive,
              ]}
            >
              ·
            </Text>
            <Text
              style={[
                styles.upvoteCount,
                hasUpvoted && styles.upvoteLabelActive,
              ]}
            >
              {incident.confirmationsCount}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lihat detail dan tindak lanjut"
            style={({ pressed }) => [
              styles.commentBtn,
              pressed && styles.pressedState,
            ]}
            onPress={() => onPressDetails?.(incident)}
          >
            <Ionicons
              name="chatbubble-outline"
              size={18}
              color={colors.secondary}
            />
            <Text style={styles.commentCountText}>
              {incident.commentsCount ?? 2}
            </Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lihat titik insiden di peta"
          style={({ pressed }) => [
            styles.mapLinkBtn,
            pressed && styles.pressedState,
          ]}
          onPress={() => onOpenMap(incident)}
        >
          <Ionicons name="location-outline" size={16} color={colors.textMain} />
          <Text style={styles.mapLinkText}>Lihat Peta</Text>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  postContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  authorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm + 2,
    gap: spacing.sm,
  },
  authorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  avatarWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontSize: 13,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
  },
  authorMeta: {
    flex: 1,
  },
  authorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  authorName: {
    fontSize: 14,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
    flexShrink: 1,
  },
  dotSeparator: {
    fontSize: 12,
    color: colors.textMuted,
  },
  timeText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  locationSubtext: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
    letterSpacing: 0.1,
  },
  narrativeBlock: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  postTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    lineHeight: 23,
    letterSpacing: -0.3,
    marginBottom: 5,
  },
  postDescription: {
    fontSize: 14,
    color: colors.textBody,
    lineHeight: 20,
  },
  mediaFrame: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: colors.surfaceSubtle,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  mediaFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  mediaFallbackText: {
    fontSize: typography.size.xs,
    color: colors.textMuted,
  },
  evacPill: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(220, 38, 38, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  evacPillText: {
    color: colors.textInverse,
    fontSize: 11,
    fontWeight: typography.weight.semibold,
    letterSpacing: 0.2,
  },
  gpsGlassPill: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.glassDark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  gpsGlassText: {
    color: colors.textInverse,
    fontSize: 11,
    fontWeight: typography.weight.medium,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 12,
    paddingBottom: 14,
  },
  actionLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  upvoteCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 34,
    paddingHorizontal: 12,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.borderDark,
    backgroundColor: colors.surface,
    gap: 5,
  },
  upvoteCapsuleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  upvoteLabel: {
    fontSize: 12.5,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  upvoteDivider: {
    fontSize: 12,
    color: colors.textMuted,
  },
  upvoteCount: {
    fontSize: 12.5,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  upvoteLabelActive: {
    color: colors.textInverse,
  },
  commentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  commentCountText: {
    fontSize: 13,
    fontWeight: typography.weight.medium,
    color: colors.secondary,
  },
  mapLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingLeft: 8,
  },
  mapLinkText: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  pressedState: {
    opacity: 0.7,
  },
});
