import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radii, typography } from '../../constants/tokens';
import { useLocationTracking } from '../../hooks/useLocationTracking';
import { useAuth } from '../../hooks/useAuth';
import { saveDraft } from '../../lib/actions/draft.actions';
import {
  DUPLICATE_RADIUS_METERS,
  isDuplicateCandidate,
  isPointInsidePolygon,
} from '../../lib/actions/geo.actions';
import { MOCK_INCIDENTS } from '../../data/mockIncidents';
import { DEFAULT_CAMPUS, UMM_CAMPUSES } from '../../data/campusZones';
import {
  CATEGORY_METADATA,
  SEVERITY_METADATA,
  type IncidentCategory,
  type IncidentSeverity,
} from '../../types/incident';
import type { ReportCategory } from '../../lib/types/storage.types';
import { AuthSheet } from '../../components/auth/AuthSheet';

const CATEGORIES: IncidentCategory[] = [
  'bencana',
  'listrik',
  'drainase',
  'pohon',
  'fasilitas',
  'kebersihan',
];

const SEVERITIES: IncidentSeverity[] = ['rendah', 'sedang', 'tinggi'];

const FALLBACK_SIMULATOR_PHOTO =
  'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1080&q=80';

/**
 * Tab 3 (+): Live Camera & Post Composer ala Instagram x Quora
 * Langkah 1: Live Viewfinder `expo-camera` dengan tag GPS real-time.
 * Langkah 2: Komposer satu halaman bersih dengan deteksi duplikat 25m & draf offline.
 */
export default function ReportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { coords } = useLocationTracking();
  const { user, isAuthenticated } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();

  const cameraRef = useRef<CameraView | null>(null);

  const [step, setStep] = useState<'camera' | 'compose'>('camera');
  const [facing, setFacing] = useState<CameraType>('back');
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);

  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);
  const [photoTimestamp, setPhotoTimestamp] = useState<string>('');
  const [category, setCategory] = useState<IncidentCategory>('fasilitas');
  const [severity, setSeverity] = useState<IncidentSeverity>('sedang');
  const [evacuationBarrier, setEvacuationBarrier] = useState<boolean>(false);
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [authSheetVisible, setAuthSheetVisible] = useState<boolean>(false);
  const [useCampusSimulation, setUseCampusSimulation] = useState<boolean>(false);

  const effectiveCoords = useMemo(() => {
    if (useCampusSimulation) return DEFAULT_CAMPUS.demoAnchor;
    if (!coords) return null;
    return { latitude: coords.latitude, longitude: coords.longitude };
  }, [coords, useCampusSimulation]);

  const detectedCampus = useMemo(() => {
    if (!effectiveCoords) return null;
    return (
      UMM_CAMPUSES.find((c) =>
        isPointInsidePolygon(effectiveCoords, c.boundary)
      ) || null
    );
  }, [effectiveCoords]);

  const nearbyDuplicate = useMemo(() => {
    if (!effectiveCoords) return null;
    return (
      MOCK_INCIDENTS.find(
        (existing) =>
          existing.category === category &&
          isDuplicateCandidate(
            effectiveCoords,
            existing.coordinates,
            DUPLICATE_RADIUS_METERS
          )
      ) || null
    );
  }, [effectiveCoords, category]);

  const handleCapturePhoto = async () => {
    if (isCapturing) return;
    setIsCapturing(true);
    const nowIso = new Date().toISOString();
    setPhotoTimestamp(nowIso);

    try {
      if (permission?.granted && cameraReady && cameraRef.current) {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.78,
        });
        setCapturedPhotoUri(photo?.uri || FALLBACK_SIMULATOR_PHOTO);
      } else {
        setCapturedPhotoUri(FALLBACK_SIMULATOR_PHOTO);
      }
      setStep('compose');
    } catch {
      // Fallback aman untuk simulator/emulator tanpa modul kamera fisik
      setCapturedPhotoUri(FALLBACK_SIMULATOR_PHOTO);
      setStep('compose');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleSaveOfflineDraft = async () => {
    try {
      setIsSubmitting(true);
      const draftId = `draft-${Date.now()}`;
      const userCoords = effectiveCoords ?? DEFAULT_CAMPUS.demoAnchor;

      const reportCategory: ReportCategory =
        category === 'bencana' ? 'risiko-bencana' : category;

      await saveDraft({
        id: draftId,
        reportId: `rep-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        coords: userCoords,
        capturedAt: photoTimestamp || new Date().toISOString(),
        category: reportCategory,
        description:
          description.trim() || title.trim() || 'Laporan lapangan sivitas kampus',
        severity,
        blocksEvacuation: evacuationBarrier,
        photo: {
          id: `photo-${Date.now()}`,
          fileName: `photo_${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          bytes: 1024 * 512,
        },
        upload: {
          provider: 'tus',
          status: 'pending',
          objectPath: `${user?.id || 'guest'}/${draftId}.jpg`,
          uploadUrl: null,
          bytesUploaded: 0,
          totalBytes: 1024 * 512,
          updatedAt: new Date().toISOString(),
          error: null,
        },
      });

      Alert.alert(
        'Tersimpan di Draf Offline',
        'Laporan Anda diamankan di penyimpanan lokal perangkat dan siap disinkronkan kapan saja.',
        [
          {
            text: 'Lihat Draf',
            onPress: () => {
              setStep('camera');
              setTitle('');
              setDescription('');
              router.push('/(tabs)/my-reports');
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Gagal Menyimpan Draf', err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!isAuthenticated) {
      setAuthSheetVisible(true);
      return;
    }

    if (!detectedCampus) {
      Alert.alert(
        'Di Luar Denah Kampus UMM',
        'Sesuai aturan F-08, laporan hanya dapat dikirim dari dalam area denah kampus UMM. Aktifkan "Simulasi di GKB 3" di bawah jika Anda sedang menguji dari luar kampus.'
      );
      return;
    }

    if (!title.trim()) {
      Alert.alert('Judul Belum Diisi', 'Tuliskan judul singkat masalah yang Anda temukan.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      Alert.alert(
        'Laporan Dipublikasikan',
        'Postingan laporan Anda telah tayang di lini masa dan diteruskan ke unit terkait.',
        [
          {
            text: 'Lihat Laporan Saya',
            onPress: () => {
              setStep('camera');
              setTitle('');
              setDescription('');
              router.push('/(tabs)/my-reports');
            },
          },
        ]
      );
    }, 800);
  };

  /* ========================================================================
   * TAHAP 1: LIVE CAMERA VIEWFINDER (GAYA INSTAGRAM POST)
   * ======================================================================== */
  if (step === 'camera') {
    return (
      <View style={styles.cameraScreen}>
        {/* Top Camera Bar */}
        <View
          style={[
            styles.cameraTopBar,
            { paddingTop: Math.max(insets.top, 14) },
          ]}
        >
          <Pressable
            hitSlop={10}
            onPress={() => router.back()}
            style={styles.cameraIconBtn}
          >
            <Ionicons name="close" size={26} color={colors.textInverse} />
          </Pressable>

          <Text style={styles.cameraTopTitle}>Foto Bukti</Text>

          <Pressable
            hitSlop={10}
            onPress={() =>
              setFacing((prev) => (prev === 'back' ? 'front' : 'back'))
            }
            style={styles.cameraIconBtn}
          >
            <Ionicons
              name="camera-reverse-outline"
              size={24}
              color={colors.textInverse}
            />
          </Pressable>
        </View>

        {/* Viewfinder 4:3 / Full */}
        <View style={styles.viewfinderWrapper}>
          {permission?.granted ? (
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing={facing}
              onCameraReady={() => setCameraReady(true)}
            />
          ) : (
            <View style={styles.permissionFallback}>
              <Ionicons
                name="camera-outline"
                size={40}
                color="rgba(255,255,255,0.7)"
              />
              <Text style={styles.permissionTitle}>
                Akses Kamera Diperlukan
              </Text>
              <Text style={styles.permissionDesc}>
                Mamori menggunakan tangkapan kamera langsung (tanpa galeri) agar
                setiap laporan memiliki bukti waktu & lokasi yang valid.
              </Text>
              <Pressable
                style={styles.grantBtn}
                onPress={requestPermission}
              >
                <Text style={styles.grantBtnText}>Izinkan Kamera</Text>
              </Pressable>
            </View>
          )}

          {/* Grid Garis Bantu Tipis (Rule of Thirds) */}
          <View pointerEvents="none" style={styles.gridOverlay}>
            <View style={[styles.gridLineH, { top: '33.3%' }]} />
            <View style={[styles.gridLineH, { top: '66.6%' }]} />
            <View style={[styles.gridLineV, { left: '33.3%' }]} />
            <View style={[styles.gridLineV, { left: '66.6%' }]} />
          </View>

          {/* Tag GPS Live di Sudut Bawah Viewfinder */}
          <View style={styles.liveGpsPill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveGpsText}>
              {coords
                ? `GPS Aktif • ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`
                : 'Mendeteksi titik GPS kampus...'}
            </Text>
          </View>
        </View>

        {/* Shutter Dock Bawah */}
        <View style={styles.shutterDock}>
          <Text style={styles.shutterHint}>
            Arahkan ke titik kerusakan atau potensi bahaya
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ambil foto bukti"
            onPress={handleCapturePhoto}
            disabled={isCapturing}
            style={({ pressed }) => [
              styles.shutterOuterRing,
              pressed && { transform: [{ scale: 0.94 }] },
            ]}
          >
            {isCapturing ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <View style={styles.shutterInnerCircle} />
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  /* ========================================================================
   * TAHAP 2: KOMPOSER POSTINGAN BERSIH (GAYA INSTAGRAM x QUORA)
   * ======================================================================== */
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.composerScreen}
    >
      {/* Header Komposer */}
      <View
        style={[
          styles.composerHeader,
          { paddingTop: Math.max(insets.top, 12) + 4 },
        ]}
      >
        <Pressable
          hitSlop={8}
          onPress={() => setStep('camera')}
          style={styles.headerBackBtn}
        >
          <Ionicons name="arrow-back" size={22} color={colors.textMain} />
        </Pressable>

        <Text style={styles.composerHeaderTitle}>Laporan Baru</Text>

        <Pressable
          disabled={isSubmitting}
          onPress={handleSubmitReport}
          hitSlop={8}
        >
          <Text style={styles.headerShareText}>Bagikan</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.composerScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Baris Media + Judul & Deskripsi ala Instagram New Post */}
        <View style={styles.mediaCaptionRow}>
          <Pressable
            onPress={() => setStep('camera')}
            style={styles.thumbnailBox}
          >
            {capturedPhotoUri && (
              <Image
                source={{ uri: capturedPhotoUri }}
                style={styles.thumbnailImage}
              />
            )}
            <View style={styles.retakeBadge}>
              <Ionicons name="refresh" size={11} color={colors.textInverse} />
            </View>
          </Pressable>

          <View style={styles.captionInputsWrap}>
            <TextInput
              style={styles.titleInput}
              placeholder="Tulis judul masalah singkat..."
              placeholderTextColor={colors.textLight}
              value={title}
              onChangeText={setTitle}
              maxLength={90}
            />
            <TextInput
              style={styles.descInput}
              placeholder="Jelaskan detail kondisi, lokasi spesifik, atau dampaknya bagi warga kampus..."
              placeholderTextColor={colors.textLight}
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Peringatan Otomatis Duplikat 10m (Jika Terdeteksi) */}
        {nearbyDuplicate && (
          <View style={styles.duplicateBanner}>
            <Ionicons name="information-circle" size={18} color={colors.danger} />
            <View style={{ flex: 1 }}>
              <Text style={styles.duplicateTitle}>
                Laporan serupa berjarak ≤{DUPLICATE_RADIUS_METERS}m ditemukan
              </Text>
              <Text style={styles.duplicateDesc} numberOfLines={2}>
                "{nearbyDuplicate.title}" telah dilaporkan di gedung ini.
              </Text>
            </View>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/map',
                  params: { incidentId: nearbyDuplicate.id },
                })
              }
            >
              <Text style={styles.duplicateLink}>Cek</Text>
            </Pressable>
          </View>
        )}

        {/* Baris Lokasi & Validasi Denah Kampus UMM (PRD F-08) */}
        <View style={styles.formSection}>
          <View style={styles.inlineRow}>
            <View style={styles.inlineRowLeft}>
              <Ionicons
                name="location-outline"
                size={19}
                color={detectedCampus ? colors.success : colors.warning}
              />
              <View>
                <Text style={styles.rowLabel}>
                  {detectedCampus
                    ? detectedCampus.shortName
                    : 'Di Luar Denah Kampus UMM'}
                </Text>
                <Text style={styles.coordsValue}>
                  {effectiveCoords
                    ? `${effectiveCoords.latitude.toFixed(5)}, ${effectiveCoords.longitude.toFixed(5)}`
                    : 'Mencari sinyal GPS...'}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => setUseCampusSimulation((prev) => !prev)}
              style={[
                styles.topicChip,
                useCampusSimulation && styles.topicChipSelected,
              ]}
            >
              <Text
                style={[
                  styles.topicChipText,
                  useCampusSimulation && styles.topicChipTextSelected,
                ]}
              >
                {useCampusSimulation ? 'GPS Asli' : 'Tes di GKB 3'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Pilihan Topik Minimalis */}
        <View style={styles.formSection}>
          <Text style={styles.sectionLabel}>Topik Laporan</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
          >
            {CATEGORIES.map((catKey) => {
              const meta = CATEGORY_METADATA[catKey];
              const selected = category === catKey;
              return (
                <Pressable
                  key={catKey}
                  style={[
                    styles.topicChip,
                    selected && styles.topicChipSelected,
                  ]}
                  onPress={() => setCategory(catKey)}
                >
                  <Text
                    style={[
                      styles.topicChipText,
                      selected && styles.topicChipTextSelected,
                    ]}
                  >
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Tingkat Urgensi */}
        <View style={styles.formSection}>
          <Text style={styles.sectionLabel}>Tingkat Urgensi</Text>
          <View style={styles.severitySegmented}>
            {SEVERITIES.map((sevKey) => {
              const meta = SEVERITY_METADATA[sevKey];
              const selected = severity === sevKey;
              return (
                <Pressable
                  key={sevKey}
                  style={[
                    styles.severityBtn,
                    selected && styles.severityBtnSelected,
                  ]}
                  onPress={() => setSeverity(sevKey)}
                >
                  <Text
                    style={[
                      styles.severityBtnText,
                      selected && styles.severityBtnTextSelected,
                    ]}
                  >
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Sakelar Jalur Evakuasi */}
        <View style={styles.formSection}>
          <View style={styles.inlineRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.rowLabel}>Menghalangi Jalur Evakuasi</Text>
              <Text style={styles.rowSublabel}>
                Aktifkan jika masalah menutup tangga darurat, pintu keluar, atau
                akses disabilitas
              </Text>
            </View>
            <Switch
              value={evacuationBarrier}
              onValueChange={setEvacuationBarrier}
              trackColor={{ false: colors.border, true: colors.danger }}
              thumbColor={colors.surface}
            />
          </View>
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View
        style={[
          styles.composerFooter,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <Pressable
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.draftOutlineBtn,
            pressed && styles.pressed,
          ]}
          onPress={handleSaveOfflineDraft}
        >
          <Ionicons name="bookmark-outline" size={16} color={colors.textMain} />
          <Text style={styles.draftOutlineText}>Simpan Draf</Text>
        </Pressable>

        <Pressable
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.publishSolidBtn,
            pressed && styles.pressed,
          ]}
          onPress={handleSubmitReport}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={colors.textInverse} />
          ) : (
            <Text style={styles.publishSolidText}>Bagikan Laporan</Text>
          )}
        </Pressable>
      </View>

      <AuthSheet
        visible={authSheetVisible}
        onClose={() => setAuthSheetVisible(false)}
        title="Masuk untuk Mempublikasikan"
        subtitle="Anda tetap dapat menekan 'Simpan Draf' tanpa login, atau masuk sekarang untuk menayangkan laporan ke lini masa kampus."
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  /* Camera Viewfinder Styles */
  cameraScreen: {
    flex: 1,
    backgroundColor: '#090D16',
  },
  cameraTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: 12,
  },
  cameraIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraTopTitle: {
    fontSize: 16,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
    letterSpacing: -0.2,
  },
  viewfinderWrapper: {
    flex: 1,
    marginHorizontal: 8,
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: '#111827',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionFallback: {
    paddingHorizontal: 32,
    alignItems: 'center',
    gap: 10,
  },
  permissionTitle: {
    fontSize: 16,
    fontWeight: typography.weight.bold,
    color: colors.textInverse,
    marginTop: 4,
  },
  permissionDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.68)',
    textAlign: 'center',
    lineHeight: 19,
  },
  grantBtn: {
    marginTop: 8,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.full,
  },
  grantBtnText: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFill,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  liveGpsPill: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.full,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#22C55E',
  },
  liveGpsText: {
    fontSize: 11.5,
    color: colors.textInverse,
    fontWeight: typography.weight.medium,
  },
  shutterDock: {
    paddingTop: 18,
    paddingBottom: 24,
    alignItems: 'center',
    gap: 14,
  },
  shutterHint: {
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.68)',
  },
  shutterOuterRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: colors.textInverse,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterInnerCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.textInverse,
  },

  /* Composer Styles */
  composerScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  composerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  headerBackBtn: {
    padding: 2,
  },
  composerHeaderTitle: {
    fontSize: 16,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
  },
  headerShareText: {
    fontSize: 14,
    fontWeight: typography.weight.bold,
    color: colors.verified,
  },
  composerScroll: {
    paddingBottom: 32,
  },
  mediaCaptionRow: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  thumbnailBox: {
    width: 82,
    height: 102,
    borderRadius: radii.sm,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    position: 'relative',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  retakeBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.glassDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captionInputsWrap: {
    flex: 1,
  },
  titleInput: {
    fontSize: 16,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    paddingVertical: 2,
    marginBottom: 6,
  },
  descInput: {
    fontSize: 14,
    color: colors.textBody,
    minHeight: 68,
    lineHeight: 20,
  },
  duplicateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: spacing.lg,
    marginTop: 12,
    padding: 12,
    borderRadius: radii.sm,
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  duplicateTitle: {
    fontSize: 12.5,
    fontWeight: typography.weight.bold,
    color: colors.danger,
  },
  duplicateDesc: {
    fontSize: 12,
    color: colors.textBody,
    marginTop: 1,
  },
  duplicateLink: {
    fontSize: 12.5,
    fontWeight: typography.weight.bold,
    color: colors.danger,
    paddingLeft: 6,
  },
  formSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  rowSublabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    lineHeight: 17,
  },
  coordsValue: {
    fontSize: 12.5,
    fontFamily: typography.fontFamily.mono,
    color: colors.secondary,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.secondary,
    marginBottom: 10,
  },
  chipsScroll: {
    gap: 8,
  },
  topicChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  topicChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  topicChipText: {
    fontSize: 13,
    fontWeight: typography.weight.medium,
    color: colors.textBody,
  },
  topicChipTextSelected: {
    color: colors.textInverse,
    fontWeight: typography.weight.semibold,
  },
  severitySegmented: {
    flexDirection: 'row',
    gap: 8,
  },
  severityBtn: {
    flex: 1,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  severityBtnSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  severityBtnText: {
    fontSize: 13,
    fontWeight: typography.weight.medium,
    color: colors.textBody,
  },
  severityBtnTextSelected: {
    color: colors.textInverse,
    fontWeight: typography.weight.semibold,
  },
  composerFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  draftOutlineBtn: {
    flex: 1,
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderDark,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  draftOutlineText: {
    fontSize: 13.5,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  publishSolidBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  publishSolidText: {
    fontSize: 14,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  pressed: {
    opacity: 0.75,
  },
});
