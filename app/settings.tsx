import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../hooks/useTheme';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { createStyles } from '../styles/profile.style';
import type { ThemePreference } from '../styles/theme';
import { useAuth } from '../hooks/useAuth';
import { useMamoriStore } from '../stores/useMamoriStore';
import {
  checkCameraPermission,
  checkLocationPermission,
} from '../lib/actions/permission.actions';
import {
  fetchAppSettings,
  updateAppSettings,
  type AppSettingsRecord,
} from '../lib/actions/profile.actions';
import { AuthSheet } from '../components/auth/AuthSheet';

/**
 * Halaman Pengaturan Aplikasi & Kebijakan Admin (`app/settings.tsx`)
 * Dipisahkan dari tampilan Profil gaya Instagram (`app/(tabs)/profile.tsx`).
 */
export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, themePreference, setThemePreference } = useTheme();
  const { feedMaxWidth, isLandscape } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);
  const { user, profile, isAuthenticated, signOut } = useAuth();

  const simulateOffline = useMamoriStore((s) => s.simulateOffline);
  const isOnline = useMamoriStore((s) => s.isOnline);
  const toggleSimulateOffline = useMamoriStore((s) => s.toggleSimulateOffline);

  const [cameraPermGranted, setCameraPermGranted] = useState(false);
  const [locationPermGranted, setLocationPermGranted] = useState(false);
  const [authSheetVisible, setAuthSheetVisible] = useState(false);

  const isAdmin = Boolean(profile?.roles.includes('admin'));
  const [adminSettings, setAdminSettings] = useState<AppSettingsRecord | null>(null);
  const [savingAdmin, setSavingAdmin] = useState(false);

  useEffect(() => {
    let isMounted = true;
    Promise.all([checkLocationPermission(), checkCameraPermission()])
      .then(([loc, cam]) => {
        if (isMounted) {
          setLocationPermGranted(loc === 'granted');
          setCameraPermGranted(cam === 'granted');
        }
      })
      .catch(() => {});

    if (isAdmin) {
      fetchAppSettings().then((cfg) => {
        if (isMounted && cfg) {
          setAdminSettings(cfg);
        }
      });
    }

    return () => {
      isMounted = false;
    };
  }, [isAdmin]);

  const handleSaveAdminSettings = async () => {
    if (!user?.id || !adminSettings) return;
    setSavingAdmin(true);
    try {
      const res = await updateAppSettings(user.id, {
        minVerifyVotes: adminSettings.minVerifyVotes,
        minResolveVotes: adminSettings.minResolveVotes,
        requireResolutionPhoto: adminSettings.requireResolutionPhoto,
        duplicateRadiusMeters: adminSettings.duplicateRadiusMeters,
        maxPhotosPerIncident: adminSettings.maxPhotosPerIncident,
      });
      if (res.ok) {
        Alert.alert(
          'Kebijakan Disimpan',
          'Ambang batas suara publik dan parameter sistem berhasil diperbarui.'
        );
      } else {
        Alert.alert('Gagal Menyimpan', res.errorMessage || 'Akses ditolak.');
      }
    } finally {
      setSavingAdmin(false);
    }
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
            router.back();
          },
        },
      ]
    );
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
              accessibilityLabel="Kembali ke Profil"
              hitSlop={8}
              style={({ pressed }) => [
                styles.iconHeaderBtn,
                pressed && styles.pressed,
              ]}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={19} color={colors.textMain} />
            </Pressable>
            <Text style={styles.headerTitle}>Pengaturan</Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
      >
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
          <Text style={styles.sectionEyebrow}>Jaringan & Sinkronisasi</Text>
          <View style={styles.cardGroup}>
            <View style={styles.listRow}>
              <View style={styles.listRowLeft}>
                <View style={styles.rowIconBox}>
                  <Ionicons
                    name={isOnline ? 'cloud-done-outline' : 'cloud-offline-outline'}
                    size={20}
                    color={isOnline ? colors.success : colors.danger}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listRowTitle}>Mode Simulasi Offline</Text>
                  <Text style={styles.listRowSub}>
                    Uji penyimpanan draf lokal & sinkronisasi otomatis saat sinyal pulih
                  </Text>
                </View>
              </View>
              <Switch
                accessibilityLabel="Aktifkan mode simulasi offline"
                value={simulateOffline}
                onValueChange={() =>
                  toggleSimulateOffline({
                    canAutoSync: isAuthenticated,
                    reporterName: profile?.name,
                  })
                }
                trackColor={{ false: colors.border, true: colors.warning }}
                thumbColor={colors.textOnAccent}
              />
            </View>
          </View>
        </View>

        <View style={styles.listSection}>
          <Text style={styles.sectionEyebrow}>Izin & Keamanan Perangkat</Text>
          <View style={styles.cardGroup}>
            <View style={styles.listRow}>
              <View style={styles.listRowLeft}>
                <View style={styles.rowIconBox}>
                  <Ionicons name="camera-outline" size={20} color={colors.textMain} />
                </View>
                <Text style={styles.listRowTitle}>Izin Kamera Langsung</Text>
              </View>
              <Text
                style={[
                  styles.permStatusText,
                  { color: cameraPermGranted ? colors.success : colors.warning },
                ]}
              >
                {cameraPermGranted ? 'Aktif' : 'Belum Aktif'}
              </Text>
            </View>

            <View style={styles.listRow}>
              <View style={styles.listRowLeft}>
                <View style={styles.rowIconBox}>
                  <Ionicons name="location-outline" size={20} color={colors.textMain} />
                </View>
                <Text style={styles.listRowTitle}>Izin Lokasi GPS</Text>
              </View>
              <Text
                style={[
                  styles.permStatusText,
                  { color: locationPermGranted ? colors.success : colors.warning },
                ]}
              >
                {locationPermGranted ? 'Aktif' : 'Belum Aktif'}
              </Text>
            </View>

            <View style={styles.listRow}>
              <View style={styles.listRowLeft}>
                <View style={styles.rowIconBox}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={20}
                    color={colors.textMain}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listRowTitle}>Enkripsi Sesi Perangkat</Text>
                  <Text style={styles.listRowSub}>
                    Token autentikasi disimpan aman di expo-secure-store
                  </Text>
                </View>
              </View>
              <Text style={[styles.permStatusText, { color: colors.verified }]}>
                Terenkripsi
              </Text>
            </View>
          </View>
        </View>

        {isAdmin && adminSettings && (
          <View style={styles.listSection}>
            <Text style={styles.sectionEyebrow}>Panel Kontrol Admin (Suara Publik)</Text>
            <View style={styles.cardGroup}>
              <View style={styles.listRow}>
                <View style={styles.listRowLeft}>
                  <Text style={styles.listRowTitle}>
                    Min. Suara &ldquo;Masih Ada&rdquo; → Terverifikasi
                  </Text>
                </View>
                <View style={styles.stepperControls}>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() =>
                      setAdminSettings((s) =>
                        s ? { ...s, minVerifyVotes: Math.max(1, s.minVerifyVotes - 1) } : s
                      )
                    }
                  >
                    <Ionicons name="remove" size={16} color={colors.textMain} />
                  </Pressable>
                  <Text style={styles.stepperValue}>{adminSettings.minVerifyVotes}</Text>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() =>
                      setAdminSettings((s) =>
                        s ? { ...s, minVerifyVotes: Math.min(50, s.minVerifyVotes + 1) } : s
                      )
                    }
                  >
                    <Ionicons name="add" size={16} color={colors.textMain} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.listRow}>
                <View style={styles.listRowLeft}>
                  <Text style={styles.listRowTitle}>
                    Min. Suara &ldquo;Sudah Beres&rdquo; → Selesai
                  </Text>
                </View>
                <View style={styles.stepperControls}>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() =>
                      setAdminSettings((s) =>
                        s ? { ...s, minResolveVotes: Math.max(1, s.minResolveVotes - 1) } : s
                      )
                    }
                  >
                    <Ionicons name="remove" size={16} color={colors.textMain} />
                  </Pressable>
                  <Text style={styles.stepperValue}>{adminSettings.minResolveVotes}</Text>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() =>
                      setAdminSettings((s) =>
                        s ? { ...s, minResolveVotes: Math.min(50, s.minResolveVotes + 1) } : s
                      )
                    }
                  >
                    <Ionicons name="add" size={16} color={colors.textMain} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.listRow}>
                <View style={styles.listRowLeft}>
                  <Text style={styles.listRowTitle}>Wajib Foto Bukti Selesai</Text>
                </View>
                <Switch
                  value={adminSettings.requireResolutionPhoto}
                  onValueChange={(val) =>
                    setAdminSettings((s) =>
                      s ? { ...s, requireResolutionPhoto: val } : s
                    )
                  }
                  trackColor={{ false: colors.border, true: colors.success }}
                  thumbColor={colors.textOnAccent}
                />
              </View>

              <View style={styles.listRow}>
                <View style={styles.listRowLeft}>
                  <Text style={styles.listRowTitle}>Radius Duplikat (meter)</Text>
                </View>
                <View style={styles.stepperControls}>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() =>
                      setAdminSettings((s) =>
                        s
                          ? {
                              ...s,
                              duplicateRadiusMeters: Math.max(
                                5,
                                s.duplicateRadiusMeters - 5
                              ),
                            }
                          : s
                      )
                    }
                  >
                    <Ionicons name="remove" size={16} color={colors.textMain} />
                  </Pressable>
                  <Text style={styles.stepperValue}>
                    {adminSettings.duplicateRadiusMeters}
                  </Text>
                  <Pressable
                    style={styles.stepperBtn}
                    onPress={() =>
                      setAdminSettings((s) =>
                        s
                          ? {
                              ...s,
                              duplicateRadiusMeters: Math.min(
                                100,
                                s.duplicateRadiusMeters + 5
                              ),
                            }
                          : s
                      )
                    }
                  >
                    <Ionicons name="add" size={16} color={colors.textMain} />
                  </Pressable>
                </View>
              </View>

              <View style={{ padding: 16 }}>
                <Pressable
                  accessibilityRole="button"
                  disabled={savingAdmin}
                  style={({ pressed }) => [
                    styles.primaryProfileBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleSaveAdminSettings}
                >
                  {savingAdmin ? (
                    <ActivityIndicator size="small" color={colors.textInverse} />
                  ) : (
                    <Text style={styles.primaryProfileBtnText}>
                      Simpan Kebijakan Admin
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        )}

        <View style={styles.listSection}>
          <Text style={styles.sectionEyebrow}>Akun</Text>
          <View style={styles.cardGroup}>
            {isAuthenticated ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Keluar dari akun"
                style={styles.listRow}
                onPress={handleSignOut}
              >
                <View style={styles.listRowLeft}>
                  <View style={styles.rowIconBox}>
                    <Ionicons name="log-out-outline" size={20} color={colors.danger} />
                  </View>
                  <Text style={[styles.listRowTitle, { color: colors.danger }]}>
                    Keluar dari Akun
                  </Text>
                </View>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Masuk ke akun sivitas"
                style={styles.listRow}
                onPress={() => setAuthSheetVisible(true)}
              >
                <View style={styles.listRowLeft}>
                  <View style={styles.rowIconBox}>
                    <Ionicons name="log-in-outline" size={20} color={colors.textMain} />
                  </View>
                  <Text style={styles.listRowTitle}>Masuk / Daftar Akun</Text>
                </View>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>

      <AuthSheet
        visible={authSheetVisible}
        onClose={() => setAuthSheetVisible(false)}
        title="Masuk ke Akun Sivitas UMM"
        subtitle="Hubungkan akun Anda untuk menyimpan sesi terenkripsi dan mengelola laporan."
      />
    </View>
  );
}
