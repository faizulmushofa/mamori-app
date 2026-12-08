import React, { memo } from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/profile.style';
import type { ProfilePhotoGridItem } from '../../lib/actions/profile.actions';

export interface ProfileShowcaseViewProps {
  name: string;
  subtitleLine: string;
  bio?: string | null;
  avatarUrl?: string | null;
  isVerified?: boolean;
  roleLabel?: string | null;
  stats: {
    reportsCount: number;
    photosCount: number;
    confirmationsCount: number;
  };
  photos: ProfilePhotoGridItem[];
  actionLabel?: string;
  onActionPress?: () => void;
  onPressPhoto: (incidentId: string) => void;
}

/**
 * Tampilan Profil gaya Instagram (Avatar + Statistik 3 Kolom + Bio + Grid Foto 3 Kolom).
 * Dipakai bersama oleh tab Profil saya (`profile.tsx`) dan Profil Publik (`user/[id].tsx`).
 */
export const ProfileShowcaseView = memo<ProfileShowcaseViewProps>(
  function ProfileShowcaseView({
    name,
    subtitleLine,
    bio,
    avatarUrl,
    isVerified = false,
    roleLabel,
    stats,
    photos,
    actionLabel,
    onActionPress,
    onPressPhoto,
  }) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);

    const initials = (name || 'Sivitas UMM')
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();

    return (
      <>
        <View style={styles.profileHero}>
          <View style={styles.heroTopRow}>
            <View style={styles.avatarLarge}>
              {avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.avatarLargeText}>{initials}</Text>
              )}
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCol}>
                <Text style={styles.statNumber}>{stats.reportsCount}</Text>
                <Text style={styles.statLabel}>Laporan</Text>
              </View>
              <View style={styles.statCol}>
                <Text style={styles.statNumber}>{stats.photosCount}</Text>
                <Text style={styles.statLabel}>Foto</Text>
              </View>
              <View style={styles.statCol}>
                <Text style={styles.statNumber}>{stats.confirmationsCount}</Text>
                <Text style={styles.statLabel}>Dukungan</Text>
              </View>
            </View>
          </View>

          <View style={styles.bioBlock}>
            <View style={styles.nameLine}>
              <Text style={styles.userName}>{name}</Text>
              {isVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={colors.verified}
                />
              )}
              {roleLabel && (
                <View style={styles.rolePill}>
                  <Text style={styles.rolePillText}>{roleLabel}</Text>
                </View>
              )}
            </View>
            <Text style={styles.userHandle}>{subtitleLine}</Text>
            {bio ? <Text style={styles.bioText}>{bio}</Text> : null}
          </View>

          {actionLabel && onActionPress && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={actionLabel}
              style={({ pressed }) => [
                styles.outlineProfileBtn,
                pressed && styles.pressed,
              ]}
              onPress={onActionPress}
            >
              <Text style={styles.outlineProfileBtnText}>{actionLabel}</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.gridHeaderRow}>
          <Text style={styles.gridHeaderTitle}>Kontribusi Foto</Text>
          <Text style={styles.gridHeaderCount}>{photos.length} foto</Text>
        </View>

        {photos.length > 0 ? (
          <View style={styles.gridContainer}>
            {photos.map((photo) => (
              <Pressable
                key={photo.id}
                accessibilityRole="button"
                accessibilityLabel={`Lihat postingan ${photo.incidentTitle}`}
                onPress={() => onPressPhoto(photo.incidentId)}
                style={({ pressed }) => [
                  styles.gridTile,
                  pressed && styles.pressed,
                ]}
              >
                <Image
                  source={{ uri: photo.url }}
                  style={styles.gridTileImage}
                  resizeMode="cover"
                />
                {photo.photoType === 'resolution' && (
                  <View style={styles.gridResolutionBadge}>
                    <Text style={styles.gridResolutionText}>SELESAI</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.gridEmptyBox}>
            <Ionicons name="images-outline" size={32} color={colors.textLight} />
            <Text style={styles.sectionTitle}>Belum Ada Foto Kontribusi</Text>
            <Text style={[styles.listRowSub, { textAlign: 'center' }]}>
              Foto laporan baru, foto bukti tambahan, maupun foto bukti selesai
              akan tampil sebagai galeri di sini.
            </Text>
          </View>
        )}
      </>
    );
  }
);
