import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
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
import { useFocusEffect, useRouter } from 'expo-router';
import {
  CameraView,
  useCameraPermissions,
  type CameraType,
  type FlashMode,
} from 'expo-camera';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/report.style';
import { useLocationTracking } from '../../hooks/useLocationTracking';
import { useAuth } from '../../hooks/useAuth';
import { useMamoriStore } from '../../stores/useMamoriStore';
import { saveDraft } from '../../lib/actions/draft.actions';
import {
  DUPLICATE_RADIUS_METERS,
  isPointInsidePolygon,
} from '../../lib/actions/geo.actions';
import { createDuplicateCandidatePipeline } from '../../lib/actions/rxjs.actions';
import { DEFAULT_CAMPUS, UMM_CAMPUSES } from '../../data/campusZones';
import {
  CATEGORY_METADATA,
  SEVERITY_METADATA,
} from '../../lib/constants/incident.constants';
import type {
  IncidentCategory,
  IncidentItem,
  IncidentSeverity,
} from '../../lib/types/incident.types';
import type { ReportCategory } from '../../lib/types/storage.types';
import { AuthSheet } from '../../components/auth/AuthSheet';
import { SyncAndOfflineBanner } from '../../components/common/SyncAndOfflineBanner';

const CATEGORIES: IncidentCategory[] = [
  'bencana',
  'listrik',
  'drainase',
  'pohon',
  'fasilitas',
  'kebersihan',
];

const SEVERITIES: IncidentSeverity[] = ['rendah', 'sedang', 'tinggi'];

const ZOOM_PRESETS = [
  { label: '1x', value: 0 },
  { label: '1.5x', value: 0.25 },
  { label: '2x', value: 0.55 },
] as const;

/**
 * Tab 3 (+): Live Camera & Komposer Postingan Laporan Bergaya Instagram
 */
export default function ReportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const {
    feedMaxWidth,
    heroMediaMaxHeight,
    isLandscape,
    isCompactHeight,
    useSplitComposer,
    landscapeFeedMaxWidth,
    landscapeMediaWidth,
  } = useResponsiveLayout();
  const shutterScale = useSharedValue(1);
  const shutterAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: shutterScale.value }],
  }));
  const { coords } = useLocationTracking();
  const { user, profile, isAuthenticated } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();

  const incidents = useMamoriStore((s) => s.incidents);
  const isOnline = useMamoriStore((s) => s.isOnline);
  const addOrPublishIncident = useMamoriStore((s) => s.addOrPublishIncident);
  const reloadDrafts = useMamoriStore((s) => s.reloadDrafts);

  const cameraRef = useRef<CameraView | null>(null);
  const duplicatePipelineRef = useRef<ReturnType<
    typeof createDuplicateCandidatePipeline
  > | null>(null);

  const [step, setStep] = useState<'camera' | 'compose'>('camera');
  const [facing, setFacing] = useState<CameraType>('back');
  const [flashMode, setFlashMode] = useState<FlashMode>('off');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [cameraZoom, setCameraZoom] = useState<number>(0);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [isScreenFocused, setIsScreenFocused] = useState<boolean>(true);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      return () => {
        setIsScreenFocused(false);
        setCameraReady(false);
      };
    }, [])
  );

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
  const [nearbyDuplicate, setNearbyDuplicate] = useState<IncidentItem | null>(
    null
  );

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

  useEffect(() => {
    const pipeline = createDuplicateCandidatePipeline({
      debounceMs: 260,
      radiusMeters: DUPLICATE_RADIUS_METERS,
    });
    duplicatePipelineRef.current = pipeline;

    const sub = pipeline.duplicateCandidate$.subscribe((candidate) => {
      setNearbyDuplicate(candidate);
    });

    return () => {
      sub.unsubscribe();
      pipeline.dispose();
      duplicatePipelineRef.current = null;
    };
  }, []);

  useEffect(() => {
    duplicatePipelineRef.current?.setIncidents(incidents);
  }, [incidents]);

  useEffect(() => {
    duplicatePipelineRef.current?.setCategory(category);
  }, [category]);

  useEffect(() => {
    duplicatePipelineRef.current?.setCoords(effectiveCoords);
  }, [effectiveCoords]);

  const handleTitleChange = (text: string) => {
    setTitle(text);
    duplicatePipelineRef.current?.setTitle(text);
  };

  const cycleFlashMode = () => {
    setFlashMode((prev) =>
      prev === 'off' ? 'auto' : prev === 'auto' ? 'on' : 'off'
    );
  };

  const handleCapturePhoto = async () => {
    if (isCapturing) return;
    shutterScale.value = withSequence(
      withSpring(0.88, { damping: 12, stiffness: 360 }),
      withSpring(1, { damping: 14, stiffness: 280 })
    );
    setIsCapturing(true);
    const nowIso = new Date().toISOString();
    setPhotoTimestamp(nowIso);

    try {
      if (permission?.granted && cameraReady && cameraRef.current) {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.78,
        });
        setCapturedPhotoUri(photo?.uri ?? null);
      } else {
        setCapturedPhotoUri(null);
      }
      setStep('compose');
    } catch {
      setCapturedPhotoUri(null);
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

      const fullDesc =
        title.trim() && description.trim()
          ? `${title.trim()}\n${description.trim()}`
          : title.trim() ||
            description.trim() ||
            'Laporan lapangan sivitas UMM';

      await saveDraft({
        id: draftId,
        reportId: `rep-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        coords: userCoords,
        capturedAt: photoTimestamp || new Date().toISOString(),
        category: reportCategory,
        description: fullDesc,
        severity,
        blocksEvacuation: evacuationBarrier,
        photo: {
          id: `photo-${Date.now()}`,
          fileName: `photo_${Date.now()}.jpg`,
          localUri: capturedPhotoUri ?? undefined,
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

      await reloadDrafts();

      Alert.alert(
        'Tersimpan di Draf Offline',
        'Laporan diamankan di penyimpanan lokal dan akan disinkronkan otomatis saat perangkat kembali online.',
        [
          {
            text: 'Lihat Draf',
            onPress: () => {
              setStep('camera');
              setCapturedPhotoUri(null);
              setTitle('');
              setDescription('');
              router.push('/(tabs)/my-reports');
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert(
        'Gagal Menyimpan Draf',
        err.message || 'Terjadi kesalahan sistem.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!detectedCampus) {
      Alert.alert(
        'Di Luar Denah Kampus UMM',
        'Laporan hanya dapat dikirim dari dalam area kampus UMM. Aktifkan "Tes di GKB 3" di bawah jika Anda sedang menguji dari luar kampus.'
      );
      return;
    }

    if (!title.trim()) {
      Alert.alert(
        'Judul Belum Diisi',
        'Tuliskan judul singkat masalah yang Anda temukan.'
      );
      return;
    }

    if (!isOnline) {
      await handleSaveOfflineDraft();
      return;
    }

    if (!isAuthenticated) {
      setAuthSheetVisible(true);
      return;
    }

    try {
      setIsSubmitting(true);
      await addOrPublishIncident({
        title: title.trim(),
        description: description.trim() || title.trim(),
        category,
        severity,
        blocksEvacuation: evacuationBarrier,
        coordinates: effectiveCoords ?? DEFAULT_CAMPUS.demoAnchor,
        campusId: detectedCampus.id,
        locationLabel: detectedCampus.shortName,
        photoUrl: capturedPhotoUri ?? undefined,
        reporterId: user?.id,
        reporterName: profile?.name ?? 'Sivitas UMM',
      });

      setStep('camera');
      setCapturedPhotoUri(null);
      setTitle('');
      setDescription('');

      Alert.alert(
        'Laporan Dipublikasikan',
        'Postingan laporan Anda telah tayang secara real-time di Feed dan Peta UMM.',
        [
          {
            text: 'Lihat di Feed',
            onPress: () => router.push('/(tabs)'),
          },
        ]
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const authorName = profile?.name || 'Sivitas UMM';
  const authorInitials = authorName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  if (step === 'camera') {
    const flashIcon =
      flashMode === 'on'
        ? 'flash'
        : flashMode === 'auto'
        ? 'flash-outline'
        : 'flash-off-outline';
    const isTorchEnabled =
      isScreenFocused &&
      cameraReady &&
      facing === 'back' &&
      flashMode === 'on';
    const effectiveFlashMode: FlashMode =
      facing === 'front' && flashMode === 'on' ? 'screen' : flashMode;

    return (
      <View
        style={[
          styles.cameraScreen,
          isLandscape && {
            flexDirection: 'row',
            paddingLeft: insets.left,
            paddingTop: isCompactHeight ? 2 : insets.top,
            paddingBottom: isCompactHeight ? 2 : 0,
          },
        ]}
      >
        <View
          style={[
            styles.viewfinderWrapper,
            isLandscape && {
              marginVertical: 4,
              marginHorizontal: 6,
              borderRadius: isCompactHeight ? 18 : 24,
            },
          ]}
        >
          {!permission?.granted ? (
            <View style={styles.permissionFallback}>
              <View style={styles.permissionIconRing}>
                <Ionicons
                  name="camera-outline"
                  size={34}
                  color={colors.textOnAccent}
                />
              </View>
              <Text style={styles.permissionTitle}>
                Kamera Bukti Langsung
              </Text>
              <Text style={styles.permissionDesc}>
                Ambil foto kondisi lapangan secara langsung untuk bukti laporan
                terverifikasi waktu & GPS UMM.
              </Text>
              <Pressable style={styles.grantBtn} onPress={requestPermission}>
                <Text style={styles.grantBtnText}>Izinkan Akses Kamera</Text>
              </Pressable>
            </View>
          ) : isScreenFocused ? (
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing={facing}
              flash={effectiveFlashMode}
              enableTorch={isTorchEnabled}
              zoom={cameraZoom}
              onCameraReady={() => setCameraReady(true)}
            />
          ) : (
            <View style={StyleSheet.absoluteFill} />
          )}

          {showGrid && (
            <View pointerEvents="none" style={styles.gridOverlay}>
              <View style={[styles.gridLineH, { top: '33.3%' }]} />
              <View style={[styles.gridLineH, { top: '66.6%' }]} />
              <View style={[styles.gridLineV, { left: '33.3%' }]} />
              <View style={[styles.gridLineV, { left: '66.6%' }]} />
            </View>
          )}

          <View
            style={[
              styles.cameraFloatingTop,
              { paddingTop: isCompactHeight ? 8 : Math.max(insets.top, 14) },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup kamera"
              hitSlop={10}
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/(tabs)')
              }
              style={({ pressed }) => [
                styles.glassCircleBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="close" size={22} color={colors.textOnAccent} />
            </Pressable>

            <View style={styles.glassControlPill}>
              <Pressable
                hitSlop={6}
                onPress={cycleFlashMode}
                style={[
                  styles.glassPillItem,
                  flashMode !== 'off' && styles.glassPillItemActive,
                ]}
              >
                <Ionicons
                  name={flashIcon}
                  size={15}
                  color={colors.textOnAccent}
                />
                <Text style={styles.glassPillLabel}>
                  {flashMode === 'auto'
                    ? 'Auto'
                    : flashMode === 'on'
                    ? 'Flash'
                    : 'Off'}
                </Text>
              </Pressable>

              <Pressable
                hitSlop={6}
                onPress={() => setShowGrid((prev) => !prev)}
                style={[
                  styles.glassPillItem,
                  showGrid && styles.glassPillItemActive,
                ]}
              >
                <Ionicons
                  name={showGrid ? 'grid' : 'grid-outline'}
                  size={14}
                  color={colors.textOnAccent}
                />
              </Pressable>
            </View>

            <Pressable
              hitSlop={8}
              onPress={() => setUseCampusSimulation((prev) => !prev)}
              style={({ pressed }) => [
                styles.campusLockPill,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor: detectedCampus ? '#22C55E' : '#F59E0B',
                  },
                ]}
              />
              <Text style={styles.campusLockText} numberOfLines={1}>
                {detectedCampus
                  ? detectedCampus.shortName.replace('UMM ', '')
                  : 'Tes GKB 3'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.viewfinderBottomBar}>
            <View style={styles.liveGpsPill}>
              <View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor: effectiveCoords ? '#22C55E' : '#F59E0B',
                  },
                ]}
              />
              <Text style={styles.liveGpsText} numberOfLines={1}>
                {effectiveCoords
                  ? `${effectiveCoords.latitude.toFixed(4)}, ${effectiveCoords.longitude.toFixed(4)}`
                  : 'Mencari GPS UMM...'}
              </Text>
            </View>

            <View style={styles.zoomPillRow}>
              {ZOOM_PRESETS.map((z) => {
                const active = cameraZoom === z.value;
                return (
                  <Pressable
                    key={z.label}
                    onPress={() => setCameraZoom(z.value)}
                    style={[styles.zoomChip, active && styles.zoomChipActive]}
                  >
                    <Text
                      style={[
                        styles.zoomChipText,
                        active && styles.zoomChipTextActive,
                      ]}
                    >
                      {z.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View
          style={[
            styles.shutterDock,
            isLandscape
              ? {
                  width: 88 + insets.right,
                  paddingTop: 10,
                  paddingBottom: 10,
                  paddingLeft: 8,
                  paddingRight: Math.max(insets.right, 10),
                  justifyContent: 'center',
                }
              : {
                  paddingTop: 14,
                  paddingBottom: Math.max(insets.bottom, 14) + 4,
                },
          ]}
        >
          <View
            style={[
              styles.shutterControlsRow,
              isLandscape
                ? {
                    flex: 1,
                    flexDirection: 'column-reverse',
                    justifyContent: 'space-evenly',
                    alignItems: 'center',
                  }
                : { maxWidth: feedMaxWidth, alignSelf: 'center' },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Lanjut tulis laporan"
              onPress={() => setStep('compose')}
              style={({ pressed }) => [
                styles.dockSideBtn,
                pressed && styles.pressed,
              ]}
            >
              {capturedPhotoUri ? (
                <Image
                  source={{ uri: capturedPhotoUri }}
                  style={styles.dockSideThumb}
                />
              ) : (
                <Ionicons
                  name="create-outline"
                  size={21}
                  color={colors.textOnAccent}
                />
              )}
            </Pressable>

            <Animated.View style={shutterAnimStyle}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ambil foto bukti"
                onPress={handleCapturePhoto}
                disabled={isCapturing}
                style={({ pressed }) => [
                  styles.shutterOuterRing,
                  isLandscape && { width: 64, height: 64, borderRadius: 32 },
                  pressed && { opacity: 0.9 },
                ]}
              >
                {isCapturing ? (
                  <ActivityIndicator color="#0F172A" />
                ) : (
                  <View
                    style={[
                      styles.shutterInnerCircle,
                      isLandscape && { borderRadius: 26 },
                    ]}
                  />
                )}
              </Pressable>
            </Animated.View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Putar kamera depan atau belakang"
              onPress={() =>
                setFacing((prev) => (prev === 'back' ? 'front' : 'back'))
              }
              style={({ pressed }) => [
                styles.dockFlipBtn,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name="camera-reverse-outline"
                size={23}
                color={colors.textOnAccent}
              />
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  const authorBannerNode = (
    <View style={[styles.authorPostBanner, useSplitComposer && { paddingHorizontal: 0, paddingVertical: 8 }]}>
      <View style={styles.authorBannerLeft}>
        <View style={styles.authorAvatar}>
          <Text style={styles.authorAvatarText}>{authorInitials}</Text>
        </View>
        <View>
          <Text style={styles.authorBannerName}>{authorName}</Text>
          <Text style={styles.authorBannerSub}>
            {detectedCampus
              ? detectedCampus.shortName
              : 'Lokasi belum masuk area kampus'}
          </Text>
        </View>
      </View>
    </View>
  );

  const mediaPreviewNode = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Buka kamera untuk mengambil atau mengulang foto bukti"
      onPress={() => setStep('camera')}
      style={({ pressed }) => [
        styles.heroMediaFrame,
        useSplitComposer
          ? { marginHorizontal: 0, width: '100%' }
          : { maxHeight: heroMediaMaxHeight },
        pressed && styles.pressed,
      ]}
    >
      {capturedPhotoUri ? (
        <>
          <Image
            source={{ uri: capturedPhotoUri }}
            style={styles.heroMediaImage}
            resizeMode="cover"
          />
          <View style={styles.retakeFloatingPill}>
            <Ionicons
              name="camera-outline"
              size={13}
              color={colors.textOnAccent}
            />
            <Text style={styles.retakeFloatingText}>Foto Ulang</Text>
          </View>
          <View style={styles.heroGpsPill}>
            <Ionicons
              name="location-outline"
              size={12}
              color={colors.textOnAccent}
            />
            <Text style={styles.heroGpsText}>
              {effectiveCoords
                ? `GPS Terkunci • ${effectiveCoords.latitude.toFixed(4)}, ${effectiveCoords.longitude.toFixed(4)}`
                : 'Mencari GPS...'}
            </Text>
          </View>
        </>
      ) : (
        <View style={styles.heroNoPhotoBox}>
          <Ionicons
            name="camera-outline"
            size={32}
            color={colors.textLight}
          />
          <Text style={styles.heroNoPhotoTitle}>Ambil Foto Bukti</Text>
          <Text style={styles.heroNoPhotoSub}>
            Ketuk untuk memotret langsung kondisi di lokasi kejadian.
          </Text>
        </View>
      )}
    </Pressable>
  );

  const composerFormNodes = (
    <>
      <View style={styles.captionBlock}>
        <TextInput
          style={styles.titleInput}
          placeholder="Tulis judul masalah singkat..."
          placeholderTextColor={colors.textLight}
          value={title}
          onChangeText={handleTitleChange}
          maxLength={90}
        />
        <TextInput
          style={[styles.descInput, useSplitComposer && { minHeight: 56 }]}
          placeholder="Tulis keterangan detail lokasi gedung UMM, dampak, atau kondisi..."
          placeholderTextColor={colors.textLight}
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
        />
      </View>

      {nearbyDuplicate && (
        <View style={styles.duplicateBanner}>
          <Ionicons
            name="information-circle"
            size={18}
            color={colors.danger}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.duplicateTitle}>
              Laporan serupa berjarak ≤{DUPLICATE_RADIUS_METERS}m terdeteksi
            </Text>
            <Text style={styles.duplicateDesc} numberOfLines={2}>
              "{nearbyDuplicate.title}" sudah aktif di area gedung ini.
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

      <View style={styles.formSection}>
        <View style={styles.inlineRow}>
          <View style={styles.inlineRowLeft}>
            <View style={styles.rowIconBadge}>
              <Ionicons
                name="location-outline"
                size={18}
                color={detectedCampus ? colors.success : colors.warning}
              />
            </View>
            <View style={{ flex: 1 }}>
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
                <Ionicons
                  name={meta.icon as any}
                  size={14}
                  color={selected ? colors.textInverse : colors.textBody}
                />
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
                <View
                  style={[
                    styles.severityDot,
                    { backgroundColor: meta.color },
                  ]}
                />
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
            accessibilityLabel="Menghalangi jalur evakuasi"
            value={evacuationBarrier}
            onValueChange={setEvacuationBarrier}
            trackColor={{ false: colors.border, true: colors.danger }}
            thumbColor={colors.textOnAccent}
          />
        </View>
      </View>
    </>
  );

  const footerButtonsNode = (
    <>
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
          <>
            <Ionicons
              name="paper-plane-outline"
              size={16}
              color={colors.textInverse}
            />
            <Text style={styles.publishSolidText}>
              {isOnline ? 'Bagikan ke Feed' : 'Simpan & Auto-Sync'}
            </Text>
          </>
        )}
      </Pressable>
    </>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.composerScreen}
    >
      <View
        style={[
          styles.composerHeader,
          {
            paddingTop: isCompactHeight ? Math.max(insets.top, 6) : Math.max(insets.top, 12) + 4,
            paddingBottom: isCompactHeight ? 8 : 12,
            paddingLeft: isLandscape ? Math.max(insets.left, 16) : 16,
            paddingRight: isLandscape ? Math.max(insets.right, 16) : 16,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kembali ke kamera"
          hitSlop={8}
          onPress={() => setStep('camera')}
          style={styles.headerBackBtn}
        >
          <Ionicons name="arrow-back" size={22} color={colors.textMain} />
        </Pressable>

        <Text style={styles.composerHeaderTitle}>Postingan Baru</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isOnline ? 'Bagikan laporan ke feed' : 'Antrekan laporan'}
          disabled={isSubmitting}
          onPress={handleSubmitReport}
          style={({ pressed }) => [
            styles.headerSharePill,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.headerShareText}>
            {isOnline ? 'Bagikan' : 'Antrekan'}
          </Text>
        </Pressable>
      </View>

      <SyncAndOfflineBanner />

      {useSplitComposer ? (
        <Animated.View
          entering={FadeIn.duration(220)}
          style={{
            flex: 1,
            flexDirection: 'row',
            width: '100%',
            maxWidth: landscapeFeedMaxWidth + 80,
            alignSelf: 'center',
            paddingLeft: Math.max(insets.left, 16),
            paddingRight: Math.max(insets.right, 16),
            paddingVertical: 10,
            gap: 16,
          }}
        >
          <View
            style={{
              width: landscapeMediaWidth + 12,
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <View>
              {authorBannerNode}
              {mediaPreviewNode}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {footerButtonsNode}
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 20 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {composerFormNodes}
          </ScrollView>
        </Animated.View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={[
              styles.composerScroll,
              { maxWidth: feedMaxWidth, width: '100%', alignSelf: 'center' },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View entering={FadeIn.duration(220)}>
              {authorBannerNode}
              {mediaPreviewNode}
              {composerFormNodes}
            </Animated.View>
          </ScrollView>

          <View
            style={[
              styles.composerFooter,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            {footerButtonsNode}
          </View>
        </>
      )}

      <AuthSheet
        visible={authSheetVisible}
        onClose={() => setAuthSheetVisible(false)}
        title="Masuk untuk Mempublikasikan"
        subtitle="Anda tetap dapat menekan 'Simpan Draf' tanpa login, atau masuk sekarang untuk menayangkan laporan ke lini masa UMM."
      />
    </KeyboardAvoidingView>
  );
}
