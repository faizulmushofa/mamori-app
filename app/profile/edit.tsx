import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/profile.style';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchUserProfileBundle,
  updateMyProfile,
} from '../../lib/actions/profile.actions';
import { useKeyboardAwareScroll } from '../../hooks/useKeyboardAwareScroll';
import { StickySubmitBar } from '../../components/auth/StickySubmitBar';

type EditFieldKey = 'name' | 'nim' | 'faculty' | 'bio' | 'avatarUrl';

/**
 * Halaman Edit Profil Pengguna (`app/profile/edit.tsx`)
 * Mengubah Nama, NIM, Fakultas, Bio, & Avatar di tabel `profiles` Supabase.
 */
export default function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { feedMaxWidth, isLandscape } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);
  const { user, profile, refreshProfile } = useAuth();

  const {
    scrollRef,
    keyboardPadding,
    isKeyboardVisible,
    handleViewportLayout,
    handleScroll,
    registerField,
    registerFocus,
  } = useKeyboardAwareScroll<EditFieldKey>({ compensatePadding: true });

  const [name, setName] = useState(profile?.name || '');
  const [nim, setNim] = useState(profile?.nim || '');
  const [faculty, setFaculty] = useState(profile?.faculty || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user?.id) return;
    fetchUserProfileBundle(user.id).then((bundle) => {
      if (!active || !bundle) return;
      setName(bundle.profile.name || '');
      setNim(bundle.profile.nim || '');
      setFaculty(bundle.profile.faculty || '');
      setBio(bundle.profile.bio || '');
      setAvatarUrl(bundle.profile.avatarUrl || '');
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleSave = async () => {
    if (!user?.id) return;
    if (!name.trim()) {
      Alert.alert('Nama Wajib Diisi', 'Masukkan nama tampilan profil Anda.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateMyProfile(user.id, {
        name,
        nim,
        faculty,
        bio,
        avatarUrl,
      });

      if (!res.ok) {
        Alert.alert(
          'Gagal Memperbarui Profil',
          res.errorMessage || 'Periksa kembali koneksi Anda.'
        );
        return;
      }

      await refreshProfile();
      router.back();
    } finally {
      setSaving(false);
    }
  };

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
              accessibilityLabel="Batal edit profil"
              hitSlop={8}
              style={({ pressed }) => [
                styles.iconHeaderBtn,
                pressed && styles.pressed,
              ]}
              onPress={() => router.back()}
            >
              <Ionicons name="close" size={19} color={colors.textMain} />
            </Pressable>
            <Text style={styles.headerTitle}>Edit Profil</Text>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        onLayout={handleViewportLayout}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        contentContainerStyle={[
          styles.verifySection,
          {
            maxWidth: feedMaxWidth,
            width: '100%',
            alignSelf: 'center',
            paddingBottom: 32 + keyboardPadding,
            borderBottomWidth: 0,
          },
        ]}
      >
        <View onLayout={registerField('name')} style={{ gap: 6 }}>
          <Text style={styles.sectionTitle}>Nama Tampilan</Text>
          <TextInput
            style={styles.flatInput}
            placeholder="Nama lengkap"
            placeholderTextColor={colors.textLight}
            value={name}
            onChangeText={setName}
            onFocus={registerFocus('name')}
          />
        </View>

        <View onLayout={registerField('nim')} style={{ gap: 6 }}>
          <Text style={styles.sectionTitle}>NIM / NIP</Text>
          <TextInput
            style={styles.flatInput}
            placeholder="Contoh: 202310370311001"
            placeholderTextColor={colors.textLight}
            value={nim}
            onChangeText={setNim}
            keyboardType="numeric"
            onFocus={registerFocus('nim')}
          />
        </View>

        <View onLayout={registerField('faculty')} style={{ gap: 6 }}>
          <Text style={styles.sectionTitle}>Fakultas / Unit</Text>
          <TextInput
            style={styles.flatInput}
            placeholder="Contoh: Teknik Informatika"
            placeholderTextColor={colors.textLight}
            value={faculty}
            onChangeText={setFaculty}
            onFocus={registerFocus('faculty')}
          />
        </View>

        <View onLayout={registerField('bio')} style={{ gap: 6 }}>
          <Text style={styles.sectionTitle}>Bio Singkat (maks 160 karakter)</Text>
          <TextInput
            style={[styles.flatInput, { height: 84, paddingTop: 12, textAlignVertical: 'top' }]}
            placeholder="Ceritakan sedikit tentang peran atau aktivitas kampus Anda..."
            placeholderTextColor={colors.textLight}
            value={bio}
            onChangeText={setBio}
            multiline
            maxLength={160}
            onFocus={registerFocus('bio')}
          />
        </View>

        <View onLayout={registerField('avatarUrl')} style={{ gap: 6 }}>
          <Text style={styles.sectionTitle}>URL Foto Profil (Opsional)</Text>
          <TextInput
            style={styles.flatInput}
            placeholder="https://..."
            placeholderTextColor={colors.textLight}
            value={avatarUrl}
            onChangeText={setAvatarUrl}
            autoCapitalize="none"
            keyboardType="url"
            onFocus={registerFocus('avatarUrl')}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          style={({ pressed }) => [
            styles.primaryProfileBtn,
            { marginTop: 8 },
            pressed && styles.pressed,
          ]}
          onPress={handleSave}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.textInverse} />
          ) : (
            <Text style={styles.primaryProfileBtnText}>Simpan Perubahan</Text>
          )}
        </Pressable>
      </ScrollView>

      {isKeyboardVisible && (
        <StickySubmitBar
          label="Simpan Perubahan"
          isLoading={saving}
          onPress={handleSave}
        />
      )}
    </View>
  );
}
