import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/profile.style';
import {
  fetchUserProfileBundle,
  type ProfileBundle,
} from '../../lib/actions/profile.actions';
import { isCampusEmail } from '../../lib/auth/auth.config';
import { ProfileShowcaseView } from '../../components/profile/ProfileShowcaseView';

/**
 * Halaman Profil Publik Sivitas (`app/user/[id].tsx`)
 * Dibuka saat pengguna mengetuk nama/avatar pelapor di Feed untuk melihat
 * bio & grid foto postingan kontribusi mereka.
 */
export default function PublicUserProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { feedMaxWidth, isLandscape } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);

  const [bundle, setBundle] = useState<ProfileBundle | null>(null);
  const [loading, setLoading] = useState(() => Boolean(id));

  useEffect(() => {
    let active = true;
    if (!id) {
      return () => {
        active = false;
      };
    }
    fetchUserProfileBundle(id)
      .then((res) => {
        if (active) setBundle(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleOpenPost = useCallback(
    (incidentId: string) => {
      router.push({
        pathname: '/(tabs)',
        params: { incidentId, focusTs: String(Date.now()) },
      });
    },
    [router]
  );

  const p = bundle?.profile;
  const facultyNim = [p?.faculty, p?.nim].filter(Boolean);
  const subtitle =
    facultyNim.length > 0
      ? facultyNim.join(' · ')
      : p?.email || 'Sivitas Kampus UMM';
  const roleBadge = p?.roles.includes('admin')
    ? 'Admin'
    : p?.roles.includes('staff')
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
          { paddingTop: Math.max(insets.top, 12) + 4, paddingBottom: 12 },
        ]}
      >
        <View
          style={[
            styles.headerInner,
            { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          <View style={styles.headerLeftRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              hitSlop={8}
              style={({ pressed }) => [
                styles.iconHeaderBtn,
                pressed && styles.pressed,
              ]}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={19} color={colors.textMain} />
            </Pressable>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {p?.name || 'Profil Sivitas'}
            </Text>
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.gridEmptyBox}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      ) : !bundle || !p ? (
        <View style={styles.gridEmptyBox}>
          <Ionicons name="person-outline" size={32} color={colors.textLight} />
          <Text style={styles.sectionTitle}>Profil Tidak Ditemukan</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <ProfileShowcaseView
            name={p.name}
            subtitleLine={subtitle}
            bio={p.bio}
            avatarUrl={p.avatarUrl}
            isVerified={isCampusEmail(p.email)}
            roleLabel={roleBadge}
            stats={{
              reportsCount: bundle.stats.reportsCount,
              photosCount: bundle.stats.photosCount,
              confirmationsCount: bundle.stats.confirmationsGiven,
            }}
            photos={bundle.photos}
            onPressPhoto={handleOpenPost}
          />
        </ScrollView>
      )}
    </View>
  );
}
