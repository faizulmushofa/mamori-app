import React, { memo, useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Image,
  StyleSheet,
  Share,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  cancelAnimation,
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
  formatFeedTimestamp,
  resolveBadgePalette,
} from '../../lib/constants/incident.constants';
import type { IncidentItem, IncidentVoteType } from '../../lib/types/incident.types';
import { formatDistance } from '../../lib/actions/geo.actions';
import { areIncidentFeedCardPropsEqual } from '../../lib/actions/performance.actions';

interface IncidentFeedCardProps {
  incident: IncidentItem;
  distanceMeters: number | null;
  hasUpvoted?: boolean;
  isOwnReport?: boolean;
  hasResolvedVote?: boolean;
  isHighlighted?: boolean;
  onUpvote: (incidentId: string, voteType?: IncidentVoteType) => void;
  onOpenMap: (incident: IncidentItem) => void;
  onPressDetails?: (incident: IncidentItem) => void;
  onPressAuthor?: (userId: string) => void;
  onAddPhoto?: (incident: IncidentItem, mode: 'evidence' | 'resolution') => void;
}

/**
 * Postingan Feed Native Minimalis (Full-Bleed ala Instagram / Threads)
 */
export const IncidentFeedCard = memo<IncidentFeedCardProps>(function IncidentFeedCard({
  incident,
  distanceMeters,
  hasUpvoted = false,
  isOwnReport = false,
  isHighlighted = false,
  onUpvote,
  onOpenMap,
  onPressDetails,
  onPressAuthor,
}) {
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const {
    feedMaxWidth,
    heroMediaMaxHeight,
    isWideScreen,
    useLandscapePostCard,
    landscapeFeedMaxWidth,
    landscapeMediaWidth,
  } = useResponsiveLayout();
  const upvoteScale = useSharedValue(1);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const photoFailed = Boolean(
    incident.photoUrl && failedPhotoUrl === incident.photoUrl
  );
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    return () => {
      cancelAnimation(upvoteScale);
    };
  }, [upvoteScale]);

  const upvoteAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: upvoteScale.value }],
  }));

  const isSupportActive = hasUpvoted || isOwnReport;

  const handleUpvotePress = () => {
    if (!isOwnReport) {
      upvoteScale.set(
        withSequence(
          withSpring(1.18, { damping: 10, stiffness: 340 }),
          withSpring(1, { damping: 14, stiffness: 260 })
        )
      );
    }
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

  const feedTime = formatFeedTimestamp(incident.createdAt);
  const placeName = incident.locationLabel || 'Area Kampus';
  const subtitleLocation =
    distanceMeters != null
      ? `${placeName} · ${formatDistance(distanceMeters)}`
      : placeName;

  const isUrgentActive =
    incident.severity === 'tinggi' && incident.status !== 'selesai';

  const galleryPhotos =
    incident.photos && incident.photos.length > 0
      ? incident.photos
      : incident.photoUrl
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

  const handleAuthorPress = () => {
    if (incident.reporterId && onPressAuthor) {
      onPressAuthor(incident.reporterId);
    }
  };

  const handleShareIncident = async () => {
    const mapsUrl = `https://maps.google.com/?q=${incident.coordinates.latitude},${incident.coordinates.longitude}`;
    const shareMessage = `${incident.title}\n📍 ${placeName} · ${statusMeta.label}\n\n${incident.description}\n\nTitik lokasi: ${mapsUrl}`;
    try {
      await Share.share({
        title: incident.title,
        message: shareMessage,
      });
    } catch {
      // dibatalkan pengguna
    }
  };

  const actionRowNode = (
    <>
      <View style={styles.actionLeftGroup}>
        <Animated.View style={upvoteAnimatedStyle}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isOwnReport
                ? 'Dukungan awal pelapor sudah tercatat'
                : 'Konfirmasi masalah masih ada di lokasi'
            }
            accessibilityState={{ selected: isSupportActive }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.iconActionBtn,
              pressed && styles.pressedState,
            ]}
            onPress={handleUpvotePress}
          >
            <Ionicons
              name={
                isSupportActive ? 'arrow-up-circle' : 'arrow-up-circle-outline'
              }
              size={23}
              color={isSupportActive ? colors.danger : colors.textMain}
            />
            <Text
              style={[
                styles.iconActionLabel,
                isSupportActive && styles.iconActionLabelActive,
              ]}
            >
              {incident.confirmationsCount}
            </Text>
          </Pressable>
        </Animated.View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lihat detail dan tindak lanjut"
          hitSlop={8}
          style={({ pressed }) => [
            styles.iconActionBtn,
            pressed && styles.pressedState,
          ]}
          onPress={() => onPressDetails?.(incident)}
        >
          <Ionicons
            name="chatbubble-outline"
            size={21}
            color={colors.textMain}
          />
          {(incident.commentsCount ?? 0) > 0 && (
            <Text style={styles.iconActionLabel}>{incident.commentsCount}</Text>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bagikan laporan ini"
          hitSlop={10}
          style={({ pressed }) => [
            styles.iconActionBtn,
            pressed && styles.pressedState,
          ]}
          onPress={handleShareIncident}
        >
          <Ionicons
            name="share-social-outline"
            size={21}
            color={colors.textMain}
          />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Buka titik lokasi di peta"
        hitSlop={10}
        style={({ pressed }) => [
          styles.mapActionBtn,
          pressed && styles.pressedState,
        ]}
        onPress={() => onOpenMap(incident)}
      >
        <Ionicons name="location-outline" size={19} color={colors.textMain} />
        <Text style={styles.mapActionText}>Peta</Text>
      </Pressable>
    </>
  );

  if (useLandscapePostCard) {
    return (
      <View
        style={[
          styles.landscapeCard,
          { maxWidth: landscapeFeedMaxWidth },
          isHighlighted && { backgroundColor: colors.surfaceSubtle },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Lihat detail foto laporan ${incident.title}`}
          onPress={() => onPressDetails?.(incident)}
          style={[styles.landscapeMediaBox, { width: landscapeMediaWidth }]}
        >
          {incident.photoUrl && !photoFailed ? (
            <Image
              source={{ uri: incident.photoUrl }}
              style={styles.mediaImage}
              resizeMode="cover"
              onError={() => setFailedPhotoUrl(incident.photoUrl ?? null)}
            />
          ) : (
            <View style={styles.mediaFallback}>
              <Ionicons name="image-outline" size={24} color={colors.textLight} />
              <Text style={styles.mediaFallbackText}>Foto lapangan</Text>
            </View>
          )}
        </Pressable>

        <View style={styles.landscapeRightCol}>
          <View style={styles.landscapeAuthorRow}>
            <View style={styles.landscapeAuthorLeft}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Lihat profil ${incident.reporterName}`}
                onPress={handleAuthorPress}
                disabled={!incident.reporterId || !onPressAuthor}
                style={styles.landscapeAuthorLeft}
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

                <View style={styles.authorMeta}>
                  <View style={styles.authorNameRow}>
                    <Text style={styles.authorName} numberOfLines={1}>
                      {incident.reporterName}
                    </Text>
                    {incident.verifiedBy === 'resmi' && (
                      <Ionicons
                        name="checkmark-circle"
                        size={13}
                        color={colors.verified}
                      />
                    )}
                  </View>
                  <Text style={styles.locationSubtext} numberOfLines={1}>
                    {subtitleLocation}
                    {feedTime.fullLabel ? ` · ${feedTime.fullLabel}` : ''}
                  </Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.statusInline}>
              <View
                style={[styles.statusDot, { backgroundColor: statusPalette.color }]}
              />
              <Text style={styles.statusText}>{statusMeta.label}</Text>
            </View>
          </View>

          <Pressable
            onPress={() => onPressDetails?.(incident)}
            style={styles.landscapeBodyBlock}
          >
            <View style={styles.metaTagRow}>
              <Text style={styles.categoryInlineText}>{categoryMeta.label}</Text>
              {isUrgentActive && (
                <Text style={styles.urgentInlineText}>· Darurat</Text>
              )}
            </View>
            <Text style={styles.postTitle} numberOfLines={1}>
              {incident.title}
            </Text>
            <Text style={styles.captionLine} numberOfLines={2}>
              {incident.description}
            </Text>
          </Pressable>

          <View style={styles.landscapeActionsRow}>{actionRowNode}</View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.postContainer,
        { maxWidth: feedMaxWidth },
        isWideScreen && {
          borderLeftWidth: StyleSheet.hairlineWidth,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderColor: colors.hairline,
        },
        isHighlighted && { backgroundColor: colors.surfaceSubtle },
      ]}
    >
      <View style={styles.authorHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Lihat profil ${incident.reporterName}`}
          onPress={handleAuthorPress}
          disabled={!incident.reporterId || !onPressAuthor}
          style={styles.authorLeft}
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

          <View style={styles.authorMeta}>
            <View style={styles.authorNameRow}>
              <Text style={styles.authorName} numberOfLines={1}>
                {incident.reporterName}
              </Text>
              {incident.verifiedBy === 'resmi' && (
                <Ionicons
                  name="checkmark-circle"
                  size={13.5}
                  color={colors.verified}
                />
              )}
            </View>

            <Text style={styles.locationSubtext} numberOfLines={1}>
              {subtitleLocation}
              {feedTime.shortClock ? ` · ${feedTime.shortClock}` : ''}
            </Text>
          </View>
        </Pressable>

        <View style={styles.statusInline}>
          <View
            style={[styles.statusDot, { backgroundColor: statusPalette.color }]}
          />
          <Text style={styles.statusText}>{statusMeta.label}</Text>
        </View>
      </View>

      {galleryPhotos.length > 1 ? (
        <View style={[styles.mediaFrame, { maxHeight: heroMediaMaxHeight }]}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
          >
            {galleryPhotos.map((photo, idx) => (
              <Pressable
                key={photo.id}
                accessibilityRole="button"
                accessibilityLabel={`Foto ke-${idx + 1} dari ${galleryPhotos.length} laporan ${incident.title}`}
                onPress={() => onPressDetails?.(incident)}
                style={{ width: Math.min(feedMaxWidth, 420), height: '100%' }}
              >
                <Image
                  source={{ uri: photo.url }}
                  style={styles.mediaImage}
                  resizeMode="cover"
                />
                <View
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    backgroundColor: 'rgba(10, 10, 10, 0.72)',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 999,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '600' }}>
                    {photo.photoType === 'resolution' ? 'Bukti Selesai · ' : ''}
                    {idx + 1}/{galleryPhotos.length}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>

          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(0, 0, 0, 0.48)']}
            style={styles.mediaBottomScrim}
          >
            <Text style={styles.scrimText}>{categoryMeta.label}</Text>
            <Text style={styles.scrimText}>
              {incident.coordinates.latitude.toFixed(4)},{' '}
              {incident.coordinates.longitude.toFixed(4)}
            </Text>
          </LinearGradient>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Lihat detail foto laporan ${incident.title}`}
          onPress={() => onPressDetails?.(incident)}
          style={[styles.mediaFrame, { maxHeight: heroMediaMaxHeight }]}
        >
          {incident.photoUrl && !photoFailed ? (
            <Image
              source={{ uri: incident.photoUrl }}
              style={styles.mediaImage}
              resizeMode="cover"
              onError={() => setFailedPhotoUrl(incident.photoUrl ?? null)}
            />
          ) : (
            <View style={styles.mediaFallback}>
              <Ionicons name="image-outline" size={26} color={colors.textLight} />
              <Text style={styles.mediaFallbackText}>Foto lapangan</Text>
            </View>
          )}

          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(0, 0, 0, 0.48)']}
            style={styles.mediaBottomScrim}
          >
            <Text style={styles.scrimText}>{categoryMeta.label}</Text>
            <Text style={styles.scrimText}>
              {incident.coordinates.latitude.toFixed(4)},{' '}
              {incident.coordinates.longitude.toFixed(4)}
            </Text>
          </LinearGradient>
        </Pressable>
      )}

      <View style={styles.actionBar}>{actionRowNode}</View>

      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.engagementBlock}
      >
        {isUrgentActive && (
          <View style={styles.metaTagRow}>
            <Text style={styles.urgentInlineText}>Prioritas Darurat</Text>
          </View>
        )}

        <Text style={styles.postTitle}>{incident.title}</Text>

        <Text
          style={styles.captionLine}
          numberOfLines={expanded ? undefined : 2}
        >
          {incident.description}
        </Text>

        {!expanded && incident.description.length > 90 && (
          <Text style={styles.moreToggleText}>selengkapnya</Text>
        )}

        <Text style={styles.timeStampBottom}>{feedTime.fullLabel}</Text>
      </Pressable>
    </View>
  );
}, areIncidentFeedCardPropsEqual);
