import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  useCameraPermissions,
  type CameraType,
  type CameraView,
  type FlashMode,
} from 'expo-camera';
import {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useLocationTracking } from '../../hooks/useLocationTracking';
import { useAuth } from '../../hooks/useAuth';
import { useCampusDetection } from '../../hooks/useCampusDetection';
import { useDuplicateDetection } from '../../hooks/useDuplicateDetection';
import {
  useReportSubmission,
  type ReportDraftPayload,
} from '../../hooks/useReportSubmission';
import { useMamoriStore } from '../../stores/useMamoriStore';
import {
  CAMPUS_SIMULATION_LABEL,
  FLASH_MODE_CYCLE,
  FLASH_MODE_ICON,
  FLASH_MODE_LABEL,
  REPORT_FALLBACK_AUTHOR,
} from '../../lib/constants/report.constants';
import type {
  IncidentCategory,
  IncidentPhotoType,
  IncidentSeverity,
} from '../../lib/types/incident.types';
import { AuthSheet } from '../../components/auth/AuthSheet';
import { ReportCameraView } from '../../components/report/ReportCameraView';
import { ReportComposerLayout } from '../../components/report/ReportComposerLayout';
import {
  DuplicateIncidentBanner,
  ReportAuthorBanner,
  ReportLocationRow,
  ReportMediaPreview,
} from '../../components/report/ReportComposerHeader';
import { ReportCaptionInputs } from '../../components/report/ReportCaptionInputs';
import {
  ReportCategoryChips,
  ReportSeveritySelector,
} from '../../components/report/ReportFieldSections';
import { ReportComposerFooter } from '../../components/report/ReportComposerFooter';

type ComposerStep = 'camera' | 'compose';
const MAX_LOCAL_PHOTOS = 5;

/**
 * Tab 3 (+): Live Camera & Komposer Postingan Laporan Multi-Foto / Bukti Selesai.
 */
export default function ReportScreen() {
  const router = useRouter();
  const {
    targetIncidentId,
    targetIncidentTitle,
    photoMode,
  } = useLocalSearchParams<{
    targetIncidentId?: string;
    targetIncidentTitle?: string;
    photoMode?: IncidentPhotoType;
  }>();

  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const layout = useResponsiveLayout();
  const { coords } = useLocationTracking();
  const { user, profile, isAuthenticated } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();

  const incidents = useMamoriStore((s) => s.incidents);
  const isOnline = useMamoriStore((s) => s.isOnline);
  const addOrPublishIncident = useMamoriStore((s) => s.addOrPublishIncident);
  const addPhotoToIncident = useMamoriStore((s) => s.addPhotoToIncident);
  const reloadDrafts = useMamoriStore((s) => s.reloadDrafts);

  const cameraRef = useRef<CameraView | null>(null);
  const shutterScale = useSharedValue(1);
  const shutterAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: shutterScale.value }],
  }));

  const [step, setStep] = useState<ComposerStep>('camera');
  const [facing, setFacing] = useState<CameraType>('back');
  const [flashMode, setFlashMode] = useState<FlashMode>('off');
  const [showGrid, setShowGrid] = useState(true);
  const [cameraZoom, setCameraZoom] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [isCapturing, setIsCapturing] = useState(false);

  const [capturedPhotoUris, setCapturedPhotoUris] = useState<string[]>([]);
  const [photoTimestamp, setPhotoTimestamp] = useState('');
  const [category, setCategory] = useState<IncidentCategory>('fasilitas');
  const [severity, setSeverity] = useState<IncidentSeverity>('sedang');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [authSheetVisible, setAuthSheetVisible] = useState(false);
  const [useCampusSimulation, setUseCampusSimulation] = useState(false);

  const isAttachMode = Boolean(targetIncidentId);
  const effectivePhotoMode: IncidentPhotoType =
    photoMode === 'resolution' ? 'resolution' : 'evidence';

  const { effectiveCoords, detectedCampus, isSimulated } = useCampusDetection(
    coords,
    useCampusSimulation
  );
  const { nearbyDuplicate, pushTitle, duplicateRadiusMeters } =
    useDuplicateDetection({ incidents, category, coords: effectiveCoords });

  const authorName = profile?.name || REPORT_FALLBACK_AUTHOR;
  const authorInitials = useMemo(
    () =>
      authorName
        .split(' ')
        .slice(0, 2)
        .map((word) => word[0])
        .join('')
        .toUpperCase(),
    [authorName]
  );

  const resetComposer = useCallback(() => {
    setStep('camera');
    setCapturedPhotoUris([]);
    setTitle('');
    setDescription('');
  }, []);

  const { isSubmitting, submitReport, saveOfflineDraft, submitAttachedPhotos } =
    useReportSubmission({
      isAuthenticated,
      isOnline,
      detectedCampus,
      userId: user?.id,
      userName: profile?.name,
      onRequireAuth: () => setAuthSheetVisible(true),
      onResetComposer: resetComposer,
      reloadDrafts,
      publishIncident: addOrPublishIncident,
      attachPhotoToIncident: addPhotoToIncident,
    });

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      return () => {
        setIsScreenFocused(false);
        setCameraReady(false);
      };
    }, [])
  );

  useEffect(() => cancelAnimation(shutterScale), [shutterScale]);

  const handleTitleChange = (text: string) => {
    setTitle(text);
    pushTitle(text);
  };

  const handleCapturePhoto = async () => {
    if (isCapturing) return;
    shutterScale.set(
      withSequence(
        withSpring(0.88, { damping: 12, stiffness: 360 }),
        withSpring(1, { damping: 14, stiffness: 280 })
      )
    );
    setIsCapturing(true);
    setPhotoTimestamp(new Date().toISOString());

    try {
      if (permission?.granted && cameraReady && cameraRef.current) {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.78,
        });
        if (photo?.uri) {
          setCapturedPhotoUris((prev) =>
            prev.length < MAX_LOCAL_PHOTOS ? [...prev, photo.uri] : prev
          );
        }
      }
    } catch {
      // Tetap lanjut ke komposer
    } finally {
      setIsCapturing(false);
      setStep('compose');
    }
  };

  const primaryPhotoUri = capturedPhotoUris[0] ?? null;

  const draftPayload: ReportDraftPayload = {
    title,
    description,
    category,
    severity,
    photoUri: primaryPhotoUri,
    photoUris: capturedPhotoUris,
    photoCapturedAt: photoTimestamp,
    coords: effectiveCoords,
  };

  const handleComposerSubmit = () => {
    if (isAttachMode && targetIncidentId) {
      void submitAttachedPhotos({
        incidentId: targetIncidentId,
        photoUris: capturedPhotoUris,
        photoType: effectivePhotoMode,
        caption: description || title,
      });
      return;
    }
    void submitReport(draftPayload);
  };

  if (step === 'camera') {
    return (
      <ReportCameraView
        isLandscape={layout.isLandscape}
        isCompactHeight={layout.isCompactHeight}
        topInset={insets.top}
        bottomInset={insets.bottom}
        leftInset={insets.left}
        rightInset={insets.right}
        contentMaxWidth={layout.feedMaxWidth}
        hasPermission={Boolean(permission?.granted)}
        isScreenFocused={isScreenFocused}
        cameraRef={cameraRef}
        facing={facing}
        flashMode={flashMode}
        cameraZoom={cameraZoom}
        showGrid={showGrid}
        isCapturing={isCapturing}
        capturedPhotoUri={primaryPhotoUri}
        coords={effectiveCoords}
        campusLabel={
          detectedCampus
            ? detectedCampus.shortName.replace('UMM ', '')
            : CAMPUS_SIMULATION_LABEL
        }
        isCampusDetected={Boolean(detectedCampus)}
        shutterAnimatedStyle={shutterAnimStyle}
        onRequestPermission={requestPermission}
        onCameraReady={() => setCameraReady(true)}
        onCameraZoomChange={setCameraZoom}
        onToggleGrid={() => setShowGrid((prev) => !prev)}
        onCycleFlash={() =>
          setFlashMode((prev) => FLASH_MODE_CYCLE[prev] ?? 'off')
        }
        onToggleCampusSimulation={() =>
          setUseCampusSimulation((prev) => !prev)
        }
        onClose={() =>
          router.canGoBack() ? router.back() : router.replace('/(tabs)')
        }
        onCapture={handleCapturePhoto}
        onFlipCamera={() =>
          setFacing((prev) => (prev === 'back' ? 'front' : 'back'))
        }
        onOpenComposer={() => setStep('compose')}
        flashIcon={FLASH_MODE_ICON[flashMode]}
        flashLabel={FLASH_MODE_LABEL[flashMode]}
      />
    );
  }

  const mediaNode = (
    <>
      <ReportAuthorBanner
        authorName={authorName}
        authorInitials={authorInitials}
        detectedCampus={detectedCampus}
        compact={layout.useSplitComposer}
      />
      <ReportMediaPreview
        photoUri={primaryPhotoUri}
        photoUris={capturedPhotoUris}
        maxPhotos={MAX_LOCAL_PHOTOS}
        coords={effectiveCoords}
        maxHeight={layout.heroMediaMaxHeight}
        compact={layout.useSplitComposer}
        onPress={() => setStep('camera')}
        onAddPhoto={() => setStep('camera')}
        onRemovePhoto={(idx) =>
          setCapturedPhotoUris((prev) => prev.filter((_, i) => i !== idx))
        }
      />
    </>
  );

  const formNode = isAttachMode ? (
    <View style={{ paddingHorizontal: layout.useSplitComposer ? 0 : 16, paddingTop: 12, gap: 12 }}>
      <View
        style={{
          padding: 12,
          borderRadius: 12,
          backgroundColor: colors.surfaceSubtle,
          borderWidth: 1,
          borderColor: colors.border,
          gap: 4,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.verified }}>
          {effectivePhotoMode === 'resolution'
            ? 'UNGGAH BUKTI SUDAH SELESAI'
            : 'GABUNG BUKTI FOTO KE LAPORAN'}
        </Text>
        <Text style={{ fontSize: 14, color: colors.textMain }}>
          {targetIncidentTitle || 'Laporan Kampus'}
        </Text>
      </View>

      <ReportCaptionInputs
        title={title}
        description={description}
        onTitleChange={setTitle}
        onDescriptionChange={setDescription}
        compact={layout.useSplitComposer}
      />
    </View>
  ) : (
    <>
      <ReportCaptionInputs
        title={title}
        description={description}
        onTitleChange={handleTitleChange}
        onDescriptionChange={setDescription}
        compact={layout.useSplitComposer}
      />

      {nearbyDuplicate && (
        <DuplicateIncidentBanner
          title={nearbyDuplicate.title}
          radiusMeters={duplicateRadiusMeters}
          onPressDetail={() =>
            router.push({
              pathname: '/(tabs)/map',
              params: { incidentId: nearbyDuplicate.id },
            })
          }
        />
      )}

      <ReportLocationRow
        detectedCampus={detectedCampus}
        coords={effectiveCoords}
        isSimulated={isSimulated}
        onToggleSimulation={() => setUseCampusSimulation((prev) => !prev)}
      />

      <ReportCategoryChips value={category} onChange={setCategory} />
      <ReportSeveritySelector value={severity} onChange={setSeverity} />
    </>
  );

  const footerNode = (
    <ReportComposerFooter
      isOnline={isOnline}
      isSubmitting={isSubmitting}
      onSaveDraft={() => saveOfflineDraft(draftPayload)}
      onSubmit={handleComposerSubmit}
    />
  );

  return (
    <ReportComposerLayout
      layout={layout}
      insets={insets}
      isOnline={isOnline}
      isSubmitting={isSubmitting}
      onBack={() => setStep('camera')}
      onSubmit={handleComposerSubmit}
      mediaNode={mediaNode}
      formNode={formNode}
      footerNode={footerNode}
    >
      <AuthSheet
        visible={authSheetVisible}
        onClose={() => setAuthSheetVisible(false)}
        title="Masuk untuk Mempublikasikan"
        subtitle="Anda tetap dapat menekan 'Simpan Draf' tanpa login, atau masuk sekarang untuk menayangkan laporan ke lini masa UMM."
      />
    </ReportComposerLayout>
  );
}
