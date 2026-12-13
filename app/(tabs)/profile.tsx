import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/profile.style';
import { useAuth } from '../../hooks/useAuth';
import { useMamoriStore } from '../../stores/useMamoriStore';
import {
  fetchUserProfileBundle,
  type ProfileBundle,
} from '../../lib/actions/profile.actions';
import { AuthSheet } from '../../components/auth/AuthSheet';
import { SyncAndOfflineBanner } from '../../components/common/SyncAndOfflineBanner';
import { ProfileShowcaseView } from '../../components/profile/ProfileShowcaseView';

/**
 * Tab 5: Profil Sivitas Gaya Instagram (Bio + Grid Foto Kontribusi)
 * Pengaturan perangkat & panel admin dipisahkan ke halaman `app/settings.tsx` (ikon ⚙️).
 */
export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { feedMaxWidth, isLandscape, isCompactHeight } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);
  const { profile, isAuthenticated } = useAuth();

  const upvotedCount = useMamoriStore((s) => Object.keys(s.upvotedIds).length);
  const incidents = useMamoriStore((s) => s.incidents);

  const [authSheetVisible, setAuthSheetVisible] = useState(false);
  const [bundle, setBundle] = useState<ProfileBundle | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const profileId = profile?.id;

  const loadBundle = useCallback(async () => {
    if (!profileId) {
      setBundle(null);
      return;
    }
    const res = await fetchUserProfileBundle(profileId);
    if (res) {
      setBundle(res);
    }
  }, [profileId]);

  useFocusEffect(
    useCallback(() => {
      void loadBundle();
    }, [loadBundle])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadBundle();
    } finally {
      setRefreshing(false);
    }
  }, [loadBundle]);

  const handleOpenPost = useCallback(
    (incidentId: string) => {
      router.push({
        pathname: '/(tabs)',
        params: { incidentId, focusTs: String(Date.now()) },
      });
    },
    [router]
  );

  const myIncidentsCount = profile?.id
    ? incidents.filter((item) => item.reporterId === profile.id).length
    : 0;

  const displayProfile = bundle?.profile;
  const displayName = displayProfile?.name || profile?.name || 'Pengguna Tamu';
  const facultyNimParts = [
    displayProfile?.faculty || profile?.faculty,
    displayProfile?.nim || profile?.nim,
  ].filter(Boolean);

  const subtitleLine = isAuthenticated
    ? facultyNimParts.length > 0
      ? facultyNimParts.join(' · ')
      : displayProfile?.email || profile?.email || 'Sivitas UMM'
    : 'Mode jelajah publik • Masuk untuk melapor & berkontribusi';

  const roleBadge =
    displayProfile?.roles.includes('admin') || profile?.role === 'admin'
      ? 'Admin'
      : displayProfile?.roles.includes('staff') || profile?.role === 'staff'
      ? 'Staf'
      : null;

  return (
    <View
      style={[
        styles.container,
        isLandscape && { paddingLeft: insets.left, paddingRight: insets.right },
      ]}
    >
      <View
        style={[
          styles.header,
          {
            paddingTop: isCompactHeight
              ? Math.max(insets.top, 6) + 2
              : Math.max(insets.top, 12) + 4,
            paddingBottom: isCompactHeight ? 8 : 12,
          },
        ]}
      >
        <View
          style={[
            styles.headerInner,
            { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          <Text style={styles.headerTitle} numberOfLines={1}>
            {isAuthenticated ? displayName : 'Profil'}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buka pengaturan aplikasi"
            hitSlop={8}
            style={({ pressed }) => [
              styles.iconHeaderBtn,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push('/settings')}
          >
            <Ionicons name="settings-outline" size={19} color={colors.textMain} />
          </Pressable>
        </View>
      </View>

      <SyncAndOfflineBanner />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            maxWidth: feedMaxWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {isAuthenticated ? (
          <ProfileShowcaseView
            name={displayName}
            subtitleLine={subtitleLine}
            bio={displayProfile?.bio ?? profile?.bio}
            avatarUrl={displayProfile?.avatarUrl ?? profile?.avatarUrl}
            isVerified={Boolean(profile?.isCampusVerified)}
            roleLabel={roleBadge}
            stats={{
              reportsCount: bundle?.stats.reportsCount ?? myIncidentsCount,
              photosCount: bundle?.stats.photosCount ?? 0,
              confirmationsCount: bundle?.stats.confirmationsGiven ?? upvotedCount,
            }}
            photos={bundle?.photos ?? []}
            actionLabel="Edit Profil"
            onActionPress={() => router.push('/profile/edit')}
            onPressPhoto={handleOpenPost}
          />
        ) : (
          <View style={styles.profileHero}>
            <View style={styles.heroTopRow}>
              <View style={styles.avatarLarge}>
                <Ionicons name="person-outline" size={28} color={colors.textLight} />
              </View>
              <View style={styles.statsRow}>
                <View style={styles.statCol}>
                  <Text style={styles.statNumber}>0</Text>
                  <Text style={styles.statLabel}>Laporan</Text>
                </View>
                <View style={styles.statCol}>
                  <Text style={styles.statNumber}>0</Text>
                  <Text style={styles.statLabel}>Foto</Text>
                </View>
                <View style={styles.statCol}>
                  <Text style={styles.statNumber}>{upvotedCount}</Text>
                  <Text style={styles.statLabel}>Dukungan</Text>
                </View>
              </View>
            </View>

            <View style={styles.bioBlock}>
              <Text style={styles.userName}>Pengguna Tamu</Text>
              <Text style={styles.userHandle}>{subtitleLine}</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Masuk atau daftar akun sivitas UMM"
              style={({ pressed }) => [
                styles.primaryProfileBtn,
                pressed && styles.pressed,
              ]}
              onPress={() => setAuthSheetVisible(true)}
            >
              <Text style={styles.primaryProfileBtnText}>
                Masuk / Daftar Akun Sivitas UMM
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <AuthSheet
        visible={authSheetVisible}
        onClose={() => setAuthSheetVisible(false)}
        title="Masuk ke Akun Sivitas UMM"
        subtitle="Kelola profil Anda, unggah bukti foto laporan, dan tampilkan kontribusi kampus Anda."
      />
    </View>
  );
}
