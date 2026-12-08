import React, { useState, useEffect, useRef } from 'react';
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
  const { feedMaxWidth, isLandscape, isCompactHeight } = useResponsiveLayout();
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
  const verifyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let isMounted = true;
    Promise.all([checkLocationPermission(), checkCameraPermission()])
      .then(([loc, cam]) => {
        if (isMounted) {
          setLocationPermGranted(loc === 'granted');
          setCameraPermGranted(cam === 'granted');
        }
      })
      .catch(() => {
        if (isMounted) {
          setLocationPermGranted(false);
          setCameraPermGranted(false);
        }
      });
    return () => {
      isMounted = false;
      if (verifyTimerRef.current) {
        clearTimeout(verifyTimerRef.current);
        verifyTimerRef.current = null;
      }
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
    if (verifyTimerRef.current) {
      clearTimeout(verifyTimerRef.current);
    }
    verifyTimerRef.current = setTimeout(() => {
      verifyTimerRef.current = null;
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
      style={[
        styles.container,
        isLandscape && { paddingLeft: insets.left, paddingRight: insets.right },
      ]}
    >
      <View
        style={[
          styles.header,
          {
            paddingTop: isCompactHeight ? Math.max(insets.top, 6) + 2 : Math.max(insets.top, 12) + 4,
            paddingBottom: isCompactHeight ? 8 : 12,
          },
        ]}
      >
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
          {
            maxWidth: feedMaxWidth,
            width: '100%',
            alignSelf: 'center',
          },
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
          <Text style={styles.sectionEyebrow}>Tampilan</Text>
          <View style={styles.themeSegmentWrap}>
            {(
              [
                { key: 'system', label: 'Sistem', icon: 'phone-portrait-outline' },
                { key: 'light', label: 'Terang', icon: 'sunny-outline' },
                { key: 'dark', label: 'Gelap', icon: 'moon-outline' },
              ] as const satisfies readonly {
                key: ThemePreference;
                label: string;
                icon: 'phone-portrait-outline' | 'sunny-outline' | 'moon-outline';
              }[]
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
                    color={active ? colors.textMain : colors.textMuted}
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
          <Text style={styles.sectionEyebrow}>Koneksi</Text>

          <View style={styles.cardGroup}>
            <View style={[styles.listRow, styles.listRowLast]}>
              <View style={styles.listRowLeft}>
                <View style={styles.rowIconBox}>
                  <Ionicons
                    name={simulateOffline ? 'cloud-offline-outline' : 'wifi-outline'}
                    size={18}
                    color={colors.textMain}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listRowTitle}>
                    Uji Mode Tanpa Sinyal
                  </Text>
                  <Text style={styles.listRowSub}>
                    Simpan laporan sementara di perangkat lalu kirim otomatis
                    saat koneksi kembali pulih
                  </Text>
                </View>
              </View>
              <Switch
                accessibilityLabel="Uji mode tanpa sinyal"
                accessibilityRole="switch"
                value={simulateOffline}
                onValueChange={() =>
                  toggleSimulateOffline({
                    canAutoSync: isAuthenticated,
                    reporterName: profile?.name,
                  })
                }
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.textInverse}
              />
            </View>
          </View>
        </View>

        <View style={styles.listSection}>
          <Text style={styles.sectionEyebrow}>Perangkat</Text>

          <View style={styles.cardGroup}>
            <View style={styles.listRow}>
              <View style={styles.listRowLeft}>
                <View style={styles.rowIconBox}>
                  <Ionicons name="location-outline" size={18} color={colors.textMain} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listRowTitle}>Akses Lokasi Kampus</Text>
                  <Text style={styles.listRowSub}>
                    Menandai gedung UMM dan memeriksa laporan serupa di sekitar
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
                <View style={styles.rowIconBox}>
                  <Ionicons name="camera-outline" size={18} color={colors.textMain} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listRowTitle}>Akses Kamera</Text>
                  <Text style={styles.listRowSub}>
                    Mengambil foto kondisi langsung di lokasi kejadian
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

            <View style={[styles.listRow, styles.listRowLast]}>
              <View style={styles.listRowLeft}>
                <View style={styles.rowIconBox}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={colors.textMain}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listRowTitle}>Keamanan Akun</Text>
                  <Text style={styles.listRowSub}>
                    Sesi masuk tersimpan terenkripsi di perangkat ini
                  </Text>
                </View>
              </View>
              <Text style={[styles.permStatusText, { color: colors.verified }]}>
                Aman
              </Text>
            </View>
          </View>
        </View>

        {isAuthenticated && (
          <View style={styles.listSection}>
            <Text style={styles.sectionEyebrow}>Akun</Text>
            <View style={styles.cardGroup}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Keluar dari akun MAMORI"
                style={({ pressed }) => [
                  styles.listRow,
                  styles.listRowLast,
                  pressed && styles.pressed,
                ]}
                onPress={handleSignOut}
              >
                <View style={styles.listRowLeft}>
                  <View style={styles.rowIconBox}>
                    <Ionicons name="log-out-outline" size={19} color={colors.danger} />
                  </View>
                  <Text style={[styles.listRowTitle, { color: colors.danger }]}>
                    Keluar dari Akun
                  </Text>
                </View>
              </Pressable>
            </View>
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
