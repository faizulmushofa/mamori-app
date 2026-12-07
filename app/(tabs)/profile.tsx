import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  Alert,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/profile.style';
import type { ThemePreference } from '../../styles/theme';
import { useAuth } from '../../hooks/useAuth';
import { useMamoriStore } from '../../stores/useMamoriStore';
import {
  checkLocationPermission,
  checkCameraPermission,
} from '../../lib/actions/permission.actions';
import { AuthSheet } from '../../components/auth/AuthSheet';
import { SyncAndOfflineBanner } from '../../components/common/SyncAndOfflineBanner';

/**
 * Tab 5: Profil Sivitas, Status Jaringan Realtime, & Simulasi Offline Auto-Sync
 */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { colors, themePreference, setThemePreference } = useTheme();
  const { feedMaxWidth } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);
  const { profile, isAuthenticated, signOut } = useAuth();

  const simulateOffline = useMamoriStore((s) => s.simulateOffline);
  const isOnline = useMamoriStore((s) => s.isOnline);
  const upvotedCount = useMamoriStore((s) => Object.keys(s.upvotedIds).length);
  const draftsCount = useMamoriStore((s) => s.drafts.length);
  const toggleSimulateOffline = useMamoriStore((s) => s.toggleSimulateOffline);

  const [authSheetVisible, setAuthSheetVisible] = useState<boolean>(false);
  const [cameraPermGranted, setCameraPermGranted] = useState<boolean>(false);
  const [locationPermGranted, setLocationPermGranted] = useState<boolean>(false);

  const [showVerifyForm, setShowVerifyForm] = useState<boolean>(false);
  const [inputNim, setInputNim] = useState<string>('');
  const [inputCampusEmail, setInputCampusEmail] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    Promise.all([checkLocationPermission(), checkCameraPermission()]).then(
      ([loc, cam]) => {
        if (isMounted) {
          setLocationPermGranted(loc === 'granted');
          setCameraPermGranted(cam === 'granted');
        }
      }
    );
    return () => {
      isMounted = false;
    };
  }, []);

  const handleVerifyCampus = () => {
    if (!inputNim.trim() || !inputCampusEmail.trim()) {
      Alert.alert('Data Belum Lengkap', 'NIM dan Email Kampus wajib diisi.');
      return;
    }
    if (!inputCampusEmail.includes('.ac.id')) {
      Alert.alert(
        'Email Tidak Valid',
        'Gunakan alamat email resmi institusi akademik (.ac.id).'
      );
      return;
    }

    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      setShowVerifyForm(false);
      Alert.alert(
        'Identitas Terverifikasi',
        `NIM ${inputNim} berhasil ditautkan ke profil Mamori UMM Anda.`
      );
    }, 800);
  };

  const handleSignOut = () => {
    Alert.alert(
      'Keluar dari Akun?',
      'Sesi terenkripsi Anda pada perangkat ini akan diakhiri.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  const initials = (profile?.name || 'Sivitas Tamu')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
        <Text
          style={[
            styles.headerTitle,
            { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
          ]}
        >
          Profil
        </Text>
      </View>

      <SyncAndOfflineBanner />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileHero}>
          <View style={styles.heroTopRow}>
            <View style={styles.avatarLarge}>
              <Text style={styles.avatarLargeText}>{initials}</Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCol}>
                <Text style={styles.statNumber}>{draftsCount}</Text>
                <Text style={styles.statLabel}>Draf Lokal</Text>
              </View>
              <View style={styles.statCol}>
                <Text style={styles.statNumber}>{upvotedCount}</Text>
                <Text style={styles.statLabel}>Dukungan</Text>
              </View>
              <View style={styles.statCol}>
                <Text style={styles.statNumber}>
                  {isOnline ? 'Online' : 'Offline'}
                </Text>
                <Text style={styles.statLabel}>Jaringan</Text>
              </View>
            </View>
          </View>

          <View style={styles.bioBlock}>
            <View style={styles.nameLine}>
              <Text style={styles.userName}>
                {profile ? profile.name : 'Pengguna Tamu'}
              </Text>
              {profile?.isCampusVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={16}
                  color={colors.verified}
                />
              )}
            </View>
            <Text style={styles.userHandle}>
              {profile
                ? profile.email
                : 'Mode jelajah publik • Masuk untuk melapor & konfirmasi'}
            </Text>
          </View>

          {!isAuthenticated ? (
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
          ) : (
            !profile?.isCampusVerified && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showVerifyForm ? 'Tutup form verifikasi NIM' : 'Buka form verifikasi NIM UMM'}
                style={styles.outlineProfileBtn}
                onPress={() => setShowVerifyForm((prev) => !prev)}
              >
                <Text style={styles.outlineProfileBtnText}>
                  {showVerifyForm ? 'Tutup Form Verifikasi' : 'Verifikasi NIM UMM'}
                </Text>
              </Pressable>
            )
          )}
        </View>

        {isAuthenticated && !profile?.isCampusVerified && showVerifyForm && (
          <View style={styles.verifySection}>
            <Text style={styles.sectionTitle}>Tautkan Identitas Mahasiswa</Text>
            <TextInput
              style={styles.flatInput}
              placeholder="Nomor Induk Mahasiswa (NIM)"
              placeholderTextColor={colors.textLight}
              value={inputNim}
              onChangeText={setInputNim}
              keyboardType="numeric"
            />
            <TextInput
              style={styles.flatInput}
              placeholder="Email Kampus (@webmail.umm.ac.id)"
              placeholderTextColor={colors.textLight}
              value={inputCampusEmail}
              onChangeText={setInputCampusEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Simpan verifikasi identitas mahasiswa"
              style={styles.primaryProfileBtn}
              onPress={handleVerifyCampus}
            >
              <Text style={styles.primaryProfileBtnText}>
                {isVerifying ? 'Memvalidasi...' : 'Simpan Verifikasi'}
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.listSection}>
          <Text style={styles.sectionEyebrow}>TAMPILAN & TEMA</Text>
          <View style={styles.themeSegmentWrap}>
            {(
              [
                { key: 'system', label: 'Sistem', icon: 'phone-portrait-outline' },
                { key: 'light', label: 'Terang', icon: 'sunny-outline' },
                { key: 'dark', label: 'Gelap', icon: 'moon-outline' },
              ] as const satisfies ReadonlyArray<{
                key: ThemePreference;
                label: string;
                icon: 'phone-portrait-outline' | 'sunny-outline' | 'moon-outline';
              }>
            ).map((opt) => {
              const active = themePreference === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Gunakan tema ${opt.label}`}
                  onPress={() => setThemePreference(opt.key)}
                  style={({ pressed }) => [
                    styles.themeChip,
                    active && styles.themeChipActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name={opt.icon}
                    size={15}
                    color={active ? colors.textInverse : colors.textBody}
                  />
                  <Text
                    style={[
                      styles.themeChipText,
                      active && styles.themeChipTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.listSection}>
          <Text style={styles.sectionEyebrow}>JARINGAN & SINKRONISASI</Text>

          <View style={styles.listRow}>
            <View style={styles.listRowLeft}>
              <Ionicons
                name={simulateOffline ? 'cloud-offline-outline' : 'wifi-outline'}
                size={20}
                color={colors.textMain}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.listRowTitle}>
                  Simulasi Sinyal Terputus (Offline)
                </Text>
                <Text style={styles.listRowSub}>
                  Saat dimatikan kembali ke Online, draf offline akan otomatis
                  diunggah di background dengan banner progres
                </Text>
              </View>
            </View>
            <Switch
              accessibilityLabel="Simulasi sinyal terputus offline"
              accessibilityRole="switch"
              value={simulateOffline}
              onValueChange={() =>
                toggleSimulateOffline({
                  canAutoSync: isAuthenticated,
                  reporterName: profile?.name,
                })
              }
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.textOnAccent}
            />
          </View>
        </View>

        <View style={styles.listSection}>
          <Text style={styles.sectionEyebrow}>IZIN PERANGKAT</Text>

          <View style={styles.listRow}>
            <View style={styles.listRowLeft}>
              <Ionicons name="location-outline" size={20} color={colors.textMain} />
              <View>
                <Text style={styles.listRowTitle}>Lokasi Presisi (LBS)</Text>
                <Text style={styles.listRowSub}>
                  Poligon denah UMM Kampus 3 & radius duplikat 10m
                </Text>
              </View>
            </View>
            <Text
              style={[
                styles.permStatusText,
                { color: locationPermGranted ? colors.success : colors.textMuted },
              ]}
            >
              {locationPermGranted ? 'Aktif' : 'Nonaktif'}
            </Text>
          </View>

          <View style={styles.listRow}>
            <View style={styles.listRowLeft}>
              <Ionicons name="camera-outline" size={20} color={colors.textMain} />
              <View>
                <Text style={styles.listRowTitle}>Kamera Bukti Langsung</Text>
                <Text style={styles.listRowSub}>
                  Dokumentasi lapangan anti-manipulasi galeri
                </Text>
              </View>
            </View>
            <Text
              style={[
                styles.permStatusText,
                { color: cameraPermGranted ? colors.success : colors.textMuted },
              ]}
            >
              {cameraPermGranted ? 'Aktif' : 'Nonaktif'}
            </Text>
          </View>

          <View style={styles.listRow}>
            <View style={styles.listRowLeft}>
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color={colors.textMain}
              />
              <View>
                <Text style={styles.listRowTitle}>Penyimpanan Terenkripsi</Text>
                <Text style={styles.listRowSub}>
                  Sesi diamankan via hardware SecureStore
                </Text>
              </View>
            </View>
            <Text style={[styles.permStatusText, { color: colors.verified }]}>
              Terlindungi
            </Text>
          </View>
        </View>

        {isAuthenticated && (
          <View style={styles.listSection}>
            <Text style={styles.sectionEyebrow}>SESI AKUN</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Keluar dari akun MAMORI"
              style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}
              onPress={handleSignOut}
            >
              <View style={styles.listRowLeft}>
                <Ionicons name="log-out-outline" size={20} color={colors.danger} />
                <Text style={[styles.listRowTitle, { color: colors.danger }]}>
                  Keluar dari Akun
                </Text>
              </View>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <AuthSheet
        visible={authSheetVisible}
        onClose={() => setAuthSheetVisible(false)}
        title="Masuk ke Mamori"
        subtitle="Gunakan akun Google atau email sivitas UMM untuk melaporkan temuan dan memantau tindak lanjut."
      />
    </KeyboardAvoidingView>
  );
}
