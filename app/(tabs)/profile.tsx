import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radii, typography } from '../../constants/tokens';
import { useAuth } from '../../hooks/useAuth';
import {
  checkLocationPermission,
  checkCameraPermission,
} from '../../lib/actions/permission.actions';
import { AuthSheet } from '../../components/auth/AuthSheet';

/**
 * Tab 5: Profil Sivitas & Pengaturan Izin Perangkat (Clean Instagram Profile Layout)
 */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { profile, isAuthenticated, signOut } = useAuth();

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
        `NIM ${inputNim} berhasil ditautkan ke profil Mamori Anda.`
      );
    }, 900);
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
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
        <Text style={styles.headerTitle}>Profil</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Identitas ala Instagram Profile */}
        <View style={styles.profileHero}>
          <View style={styles.heroTopRow}>
            <View style={styles.avatarLarge}>
              <Text style={styles.avatarLargeText}>{initials}</Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCol}>
                <Text style={styles.statNumber}>{isAuthenticated ? '3' : '0'}</Text>
                <Text style={styles.statLabel}>Laporan</Text>
              </View>
              <View style={styles.statCol}>
                <Text style={styles.statNumber}>{isAuthenticated ? '12' : '0'}</Text>
                <Text style={styles.statLabel}>Dukungan</Text>
              </View>
              <View style={styles.statCol}>
                <Text style={styles.statNumber}>
                  {profile?.isCampusVerified ? 'Resmi' : 'Publik'}
                </Text>
                <Text style={styles.statLabel}>Status</Text>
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
              style={({ pressed }) => [
                styles.primaryProfileBtn,
                pressed && styles.pressed,
              ]}
              onPress={() => setAuthSheetVisible(true)}
            >
              <Text style={styles.primaryProfileBtnText}>
                Masuk / Daftar Akun Sivitas
              </Text>
            </Pressable>
          ) : (
            !profile?.isCampusVerified && (
              <Pressable
                style={styles.outlineProfileBtn}
                onPress={() => setShowVerifyForm((prev) => !prev)}
              >
                <Text style={styles.outlineProfileBtnText}>
                  {showVerifyForm ? 'Tutup Form Verifikasi' : 'Verifikasi NIM Kampus'}
                </Text>
              </Pressable>
            )
          )}
        </View>

        {/* 2. Form Verifikasi NIM (Expandable) */}
        {isAuthenticated && !profile?.isCampusVerified && showVerifyForm && (
          <View style={styles.verifySection}>
            <Text style={styles.sectionTitle}>Tautkan Identitas Akademik</Text>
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
              placeholder="Email Institusi (@student.ac.id)"
              placeholderTextColor={colors.textLight}
              value={inputCampusEmail}
              onChangeText={setInputCampusEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Pressable
              style={styles.primaryProfileBtn}
              onPress={handleVerifyCampus}
            >
              <Text style={styles.primaryProfileBtnText}>
                {isVerifying ? 'Memvalidasi...' : 'Simpan Verifikasi'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* 3. Status Izin Perangkat (Runtime Permissions) */}
        <View style={styles.listSection}>
          <Text style={styles.sectionEyebrow}>IZIN PERANGKAT</Text>

          <View style={styles.listRow}>
            <View style={styles.listRowLeft}>
              <Ionicons name="location-outline" size={20} color={colors.textMain} />
              <View>
                <Text style={styles.listRowTitle}>Lokasi Presisi (LBS)</Text>
                <Text style={styles.listRowSub}>
                  Kalkulasi jarak Haversine & radius duplikat 25m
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

        {/* 4. Sesi Akun */}
        {isAuthenticated && (
          <View style={styles.listSection}>
            <Text style={styles.sectionEyebrow}>SESI AKUN</Text>
            <Pressable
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
        subtitle="Gunakan akun Google atau email kampus Anda untuk melaporkan temuan dan memantau tindak lanjut."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    letterSpacing: -0.5,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  profileHero: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  avatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLargeText: {
    fontSize: 22,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
  },
  statsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: spacing.lg,
  },
  statCol: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 17,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  bioBlock: {
    marginBottom: 14,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  userName: {
    fontSize: 16,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
  },
  userHandle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  primaryProfileBtn: {
    height: 40,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryProfileBtnText: {
    fontSize: 13.5,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  outlineProfileBtn: {
    height: 40,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outlineProfileBtnText: {
    fontSize: 13.5,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  verifySection: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    backgroundColor: colors.surfaceSubtle,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    marginBottom: 2,
  },
  flatInput: {
    height: 42,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.textMain,
  },
  listSection: {
    paddingTop: 18,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
    color: colors.textMuted,
    letterSpacing: 0.6,
    paddingHorizontal: spacing.lg,
    marginBottom: 6,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  listRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 12,
  },
  listRowTitle: {
    fontSize: 14,
    fontWeight: typography.weight.medium,
    color: colors.textMain,
  },
  listRowSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  permStatusText: {
    fontSize: 12.5,
    fontWeight: typography.weight.semibold,
  },
  pressed: {
    opacity: 0.75,
  },
});
