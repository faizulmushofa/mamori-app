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
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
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
  uploadProfileAvatar,
} from '../../lib/actions/profile.actions';
import { useKeyboardAwareScroll } from '../../hooks/useKeyboardAwareScroll';
import { StickySubmitBar } from '../../components/auth/StickySubmitBar';

type EditFieldKey = 'name' | 'nim' | 'faculty' | 'bio';

/**
 * Halaman Edit Profil Pengguna (`app/profile/edit.tsx`)
 * Mengubah Foto Profil (Galeri/Kamera -> Supabase Storage), Nama, NIM, Fakultas, & Bio.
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
  const [localAvatarUri, setLocalAvatarUri] = useState<string | null>(null);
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

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Izin Galeri Diperlukan',
        'Aktifkan izin akses galeri di pengaturan perangkat untuk memilih foto profil.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.75,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setLocalAvatarUri(result.assets[0].uri);
    }
  };

  const pickFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Izin Kamera Diperlukan',
        'Aktifkan izin kamera di pengaturan perangkat untuk memotret foto profil.'
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.75,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setLocalAvatarUri(result.assets[0].uri);
    }
  };

  const handleChoosePhoto = () => {
    if (Platform.OS === 'web') {
      void pickFromGallery();
      return;
    }

    Alert.alert('Ubah Foto Profil', 'Pilih sumber foto profil Anda:', [
      { text: 'Pilih dari Galeri', onPress: () => void pickFromGallery() },
      { text: 'Ambil dari Kamera', onPress: () => void pickFromCamera() },
      { text: 'Batal', style: 'cancel' },
    ]);
  };

  const handleRemovePhoto = () => {
    setLocalAvatarUri(null);
    setAvatarUrl('');
  };

  const handleSave = async () => {
    if (!user?.id) return;
    if (!name.trim()) {
      Alert.alert('Nama Wajib Diisi', 'Masukkan nama tampilan profil Anda.');
      return;
    }

    setSaving(true);
    try {
      let finalAvatarUrl = avatarUrl.trim();

      if (localAvatarUri) {
        const uploadRes = await uploadProfileAvatar(user.id, localAvatarUri);
        if (!uploadRes.ok || !uploadRes.publicUrl) {
          Alert.alert(
            'Gagal Mengunggah Foto Profil',
            uploadRes.errorMessage || 'Periksa kembali koneksi internet Anda.'
          );
          return;
        }
        finalAvatarUrl = uploadRes.publicUrl;
      }

      const res = await updateMyProfile(user.id, {
        name,
        nim,
        faculty,
        bio,
        avatarUrl: finalAvatarUrl,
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

  const previewUri = localAvatarUri || avatarUrl || null;
  const initials = (name || profile?.name || 'Sivitas UMM')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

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
        <View style={{ alignItems: 'center', paddingVertical: 8, gap: 10 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pilih foto profil"
            onPress={handleChoosePhoto}
            style={({ pressed }) => [
              { position: 'relative' },
              pressed && styles.pressed,
            ]}
          >
            <View
              style={[
                styles.avatarLarge,
                {
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  borderWidth: 1,
                  borderColor: colors.border,
                },
              ]}
            >
              {previewUri ? (
                <Image
                  key={previewUri}
                  source={{ uri: previewUri }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={[styles.avatarLargeText, { fontSize: 24 }]}>
                  {initials}
                </Text>
              )}
            </View>
            <View
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: colors.textMain,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: colors.background,
              }}
            >
              <Ionicons name="camera" size={14} color={colors.textInverse} />
            </View>
          </Pressable>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              accessibilityRole="button"
              onPress={handleChoosePhoto}
              style={({ pressed }) => [
                {
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 999,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '600',
                  color: colors.textMain,
                }}
              >
                Ubah Foto Profil
              </Text>
            </Pressable>

            {previewUri && (
              <Pressable
                accessibilityRole="button"
                onPress={handleRemovePhoto}
                style={({ pressed }) => [
                  { paddingHorizontal: 8, paddingVertical: 7 },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '600',
                    color: colors.danger,
                  }}
                >
                  Hapus Foto
                </Text>
              </Pressable>
            )}
          </View>
        </View>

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
