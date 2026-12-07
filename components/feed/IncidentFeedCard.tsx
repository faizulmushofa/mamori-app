import React, { memo, useState } from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/incident-card.style';
import {
  CATEGORY_METADATA,
  STATUS_METADATA,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import type { IncidentItem } from '../../lib/types/incident.types';
import { formatDistance } from '../../lib/actions/geo.actions';

interface IncidentFeedCardProps {
  incident: IncidentItem;
  distanceMeters: number | null;
  hasUpvoted?: boolean;
  isHighlighted?: boolean;
  onUpvote: (incidentId: string) => void;
  onOpenMap: (incident: IncidentItem) => void;
  onPressDetails?: (incident: IncidentItem) => void;
}

function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60000));
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Date(isoString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

/**
 * Kartu Postingan Laporan Bergaya Instagram (Header -> Media 4:3 -> Aksi -> Caption -> Waktu)
 */
export const IncidentFeedCard = memo<IncidentFeedCardProps>(function IncidentFeedCard({
  incident,
  distanceMeters,
  hasUpvoted = false,
  isHighlighted = false,
  onUpvote,
  onOpenMap,
  onPressDetails,
}) {
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { feedMaxWidth, heroMediaMaxHeight, isLandscape } = useResponsiveLayout();
  const upvoteScale = useSharedValue(1);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const upvoteAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: upvoteScale.value }],
  }));

  const handleUpvotePress = () => {
    upvoteScale.value = withSequence(
      withSpring(1.16, { damping: 10, stiffness: 320 }),
      withSpring(1, { damping: 14, stiffness: 260 })
    );
    onUpvote(incident.id);
  };

  const statusMeta = STATUS_METADATA[incident.status];
  const statusPalette = resolveBadgePalette(statusMeta, isDark);
  const categoryMeta = CATEGORY_METADATA[incident.category];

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
      ? `${placeName} • ${formatDistance(distanceMeters)}`
      : placeName;

  const isUrgentActive =
    incident.evacuationBarrier && incident.status !== 'selesai';

  return (
    <View
      style={[
        styles.postContainer,
        { maxWidth: feedMaxWidth },
        isHighlighted && {
          backgroundColor: colors.verifiedLight,
          borderLeftWidth: 3,
          borderLeftColor: colors.verified,
        },
      ]}
    >
      {/* 1. Header Penulis ala Instagram */}
      <View style={styles.authorHeader}>
        <View style={styles.authorLeft}>
          <View
            style={[
              styles.avatarRing,
              isUrgentActive
                ? styles.avatarRingUrgent
                : incident.verifiedBy === 'resmi'
                ? styles.avatarRingVerified
                : null,
            ]}
          >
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
          </View>

          <View style={styles.authorMeta}>
            <View style={styles.authorNameRow}>
              <Text style={styles.authorName} numberOfLines={1}>
                {incident.reporterName}
              </Text>
              {incident.verifiedBy === 'resmi' && (
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={colors.verified}
                />
              )}
            </View>

            <Text style={styles.locationSubtext} numberOfLines={1}>
              {subtitleLocation}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.statusPill,
            { backgroundColor: statusPalette.bgColor },
          ]}
        >
          <Text style={[styles.statusPillText, { color: statusPalette.color }]}>
            {statusMeta.label}
          </Text>
        </View>
      </View>

      {/* 2. Foto Bukti Full-Bleed 4:3 ala Instagram */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Lihat detail foto laporan ${incident.title}`}
        onPress={() => onPressDetails?.(incident)}
        style={[
          styles.mediaFrame,
          isLandscape
            ? { height: heroMediaMaxHeight, aspectRatio: undefined }
            : { maxHeight: heroMediaMaxHeight },
        ]}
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

        <View style={styles.categoryGlassPill}>
          <Ionicons
            name={categoryMeta.icon as any}
            size={12}
            color={colors.textOnAccent}
          />
          <Text style={styles.categoryGlassText}>{categoryMeta.label}</Text>
        </View>

        {incident.evacuationBarrier && (
          <View style={styles.evacPill}>
            <Text style={styles.evacPillText}>Jalur Evakuasi</Text>
          </View>
        )}

        <View style={styles.gpsGlassPill}>
          <Ionicons name="location-outline" size={12} color={colors.textOnAccent} />
          <Text style={styles.gpsGlassText}>
            GPS • {incident.coordinates.latitude.toFixed(4)},{' '}
            {incident.coordinates.longitude.toFixed(4)}
          </Text>
        </View>
      </Pressable>

      {/* 3. Baris Ikon Aksi ala Instagram */}
      <View style={styles.actionBar}>
        <View style={styles.actionLeftGroup}>
          <Animated.View style={upvoteAnimatedStyle}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Konfirmasi masalah masih ada di lokasi"
              accessibilityState={{ selected: hasUpvoted }}
              style={({ pressed }) => [
                styles.upvoteCapsule,
                hasUpvoted && styles.upvoteCapsuleActive,
                pressed && styles.pressedState,
              ]}
              onPress={handleUpvotePress}
            >
              <Ionicons
                name={hasUpvoted ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
                size={16}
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
            </Pressable>
          </Animated.View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lihat detail dan tindak lanjut"
            style={({ pressed }) => [
              styles.iconActionBtn,
              pressed && styles.pressedState,
            ]}
            onPress={() => onPressDetails?.(incident)}
          >
            <Ionicons
              name="chatbubble-outline"
              size={20}
              color={colors.textMain}
            />
            <Text style={styles.iconActionCount}>
              {incident.commentsCount ?? 0}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lihat titik insiden di peta"
            style={({ pressed }) => [
              styles.iconActionBtn,
              pressed && styles.pressedState,
            ]}
            onPress={() => onOpenMap(incident)}
          >
            <Ionicons
              name="paper-plane-outline"
              size={20}
              color={colors.textMain}
            />
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Buka peta lokasi"
          style={({ pressed }) => [
            styles.mapLinkBtn,
            pressed && styles.pressedState,
          ]}
          onPress={() => onOpenMap(incident)}
        >
          <Ionicons name="navigate-outline" size={14} color={colors.verified} />
          <Text style={styles.mapLinkText}>Lihat Peta</Text>
        </Pressable>
      </View>

      {/* 4. Hitungan Konfirmasi, Judul & Caption ala Instagram */}
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.engagementBlock}
      >
        <Text style={styles.confirmCountLine}>
          {incident.confirmationsCount} warga mengonfirmasi masih ada
        </Text>

        <Text style={styles.postTitle}>{incident.title}</Text>

        <Text
          style={styles.captionLine}
          numberOfLines={expanded ? undefined : 2}
        >
          <Text style={styles.captionAuthor}>{incident.reporterName} </Text>
          {incident.description}
        </Text>

        {!expanded && incident.description.length > 90 && (
          <Text style={styles.moreToggleText}>selengkapnya</Text>
        )}

        <Text style={styles.timeStampBottom}>{relativeTime}</Text>
      </Pressable>
    </View>
  );
});
