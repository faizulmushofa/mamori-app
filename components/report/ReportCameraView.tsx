import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { CameraView, type CameraType, type FlashMode } from 'expo-camera';
import type { AnimatedStyle } from 'react-native-reanimated';
import { useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/report.style';
import type { Coordinates } from '../../lib/types/geo.types';
import {
  CameraGridOverlay,
  CameraPermissionFallback,
  CameraStatusBar,
  CameraTopToolbar,
} from './CameraOverlay';
import { CameraShutterDock } from './CameraShutterDock';

interface ReportCameraViewProps {
  isLandscape: boolean;
  isCompactHeight: boolean;
  topInset: number;
  bottomInset: number;
  leftInset: number;
  rightInset: number;
  contentMaxWidth: number;

  hasPermission: boolean;
  isScreenFocused: boolean;
  cameraRef: React.RefObject<CameraView | null>;
  facing: CameraType;
  flashMode: FlashMode;
  cameraZoom: number;
  showGrid: boolean;
  isCapturing: boolean;
  capturedPhotoUri: string | null;

  coords: Coordinates | null;
  campusLabel: string;
  isCampusDetected: boolean;

  shutterAnimatedStyle: AnimatedStyle<ViewStyle>;

  onRequestPermission: () => void;
  onCameraReady: () => void;
  onCameraZoomChange: (zoom: number) => void;
  onToggleGrid: () => void;
  onCycleFlash: () => void;
  onToggleCampusSimulation: () => void;
  onClose: () => void;
  onCapture: () => void;
  onFlipCamera: () => void;
  onOpenComposer: () => void;
  flashIcon: string;
  flashLabel: string;
}

/**
 * Tahap 1 komposer: viewfinder kamera live + dock shutter.
 * Tata letak portrait menumpuk vertikal, landscape membagi viewfinder & dock.
 */
export const ReportCameraView: React.FC<ReportCameraViewProps> = ({
  isLandscape,
  isCompactHeight,
  topInset,
  bottomInset,
  leftInset,
  rightInset,
  contentMaxWidth,
  hasPermission,
  isScreenFocused,
  cameraRef,
  facing,
  flashMode,
  cameraZoom,
  showGrid,
  isCapturing,
  capturedPhotoUri,
  coords,
  campusLabel,
  isCampusDetected,
  shutterAnimatedStyle,
  onRequestPermission,
  onCameraReady,
  onCameraZoomChange,
  onToggleGrid,
  onCycleFlash,
  onToggleCampusSimulation,
  onClose,
  onCapture,
  onFlipCamera,
  onOpenComposer,
  flashIcon,
  flashLabel,
}) => {
  const styles = useThemedStyles(createStyles);

  const isTorchEnabled =
    isScreenFocused && hasPermission && facing === 'back' && flashMode === 'on';
  const effectiveFlashMode: FlashMode =
    facing === 'front' && flashMode === 'on' ? 'screen' : flashMode;

  return (
    <View
      style={[
        styles.cameraScreen,
        isLandscape && {
          flexDirection: 'row',
          paddingLeft: leftInset,
          paddingTop: isCompactHeight ? 2 : topInset,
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
        {!hasPermission ? (
          <CameraPermissionFallback onRequestPermission={onRequestPermission} />
        ) : isScreenFocused ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing={facing}
            flash={effectiveFlashMode}
            enableTorch={isTorchEnabled}
            zoom={cameraZoom}
            onCameraReady={onCameraReady}
          />
        ) : (
          <View style={StyleSheet.absoluteFill} />
        )}

        <CameraGridOverlay visible={showGrid} />

        <CameraTopToolbar
          topInset={topInset}
          isCompactHeight={isCompactHeight}
          flashIcon={flashIcon}
          flashLabel={flashLabel}
          isFlashActive={flashMode !== 'off'}
          showGrid={showGrid}
          onCycleFlash={onCycleFlash}
          onToggleGrid={onToggleGrid}
          onClose={onClose}
          campusLabel={campusLabel}
          isCampusDetected={isCampusDetected}
          onToggleCampusSimulation={onToggleCampusSimulation}
        />

        <CameraStatusBar
          coords={coords}
          zoom={cameraZoom}
          onZoomChange={onCameraZoomChange}
        />
      </View>

      <CameraShutterDock
        isLandscape={isLandscape}
        bottomInset={bottomInset}
        rightInset={rightInset}
        contentMaxWidth={contentMaxWidth}
        shutterAnimatedStyle={shutterAnimatedStyle}
        isCapturing={isCapturing}
        capturedPhotoUri={capturedPhotoUri}
        onCapture={onCapture}
        onOpenComposer={onOpenComposer}
        onFlipCamera={onFlipCamera}
      />
    </View>
  );
};
