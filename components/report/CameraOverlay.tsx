import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/report.style';
import {
  CAMERA_ZOOM_PRESETS,
  CAMPUS_DETECTED_COLOR,
  CAMPUS_UNKNOWN_COLOR,
} from '../../lib/constants/report.constants';

interface CameraPermissionFallbackProps {
  onRequestPermission: () => void;
}

/**
 * Placeholder viewfinder saat izin kamera belum diberikan.
 */
export const CameraPermissionFallback: React.FC<
  CameraPermissionFallbackProps
> = ({ onRequestPermission }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.permissionFallback}>
      <View style={styles.permissionIconRing}>
        <Ionicons name="camera-outline" size={34} color={colors.textOnAccent} />
      </View>
      <Text style={styles.permissionTitle}>Kamera Bukti Langsung</Text>
      <Text style={styles.permissionDesc}>
        Ambil foto kondisi lapangan secara langsung untuk bukti laporan
        terverifikasi waktu & GPS UMM.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Izinkan akses kamera"
        style={styles.grantBtn}
        onPress={onRequestPermission}
      >
        <Text style={styles.grantBtnText}>Izinkan Akses Kamera</Text>
      </Pressable>
    </View>
  );
};

interface CameraGridOverlayProps {
  visible: boolean;
}

/** Garis bantu komposisi (rule of thirds) di atas viewfinder. */
export const CameraGridOverlay: React.FC<CameraGridOverlayProps> = ({
  visible,
}) => {
  const styles = useThemedStyles(createStyles);

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={styles.gridOverlay}>
      <View style={[styles.gridLineH, { top: '33.3%' }]} />
      <View style={[styles.gridLineH, { top: '66.6%' }]} />
      <View style={[styles.gridLineV, { left: '33.3%' }]} />
      <View style={[styles.gridLineV, { left: '66.6%' }]} />
    </View>
  );
};

interface CameraToolbarProps {
  /** Jarak dari tepi atas layar (safe-area aware). */
  topInset: number;
  isCompactHeight: boolean;
  flashIcon: string;
  flashLabel: string;
  isFlashActive: boolean;
  showGrid: boolean;
  onCycleFlash: () => void;
  onToggleGrid: () => void;
  onClose: () => void;
  campusLabel: string;
  isCampusDetected: boolean;
  onToggleCampusSimulation: () => void;
}

/**
 * Baris kontrol melayang di atas viewfinder: tombol tutup, flash, grid,
 * dan indikator kunci lokasi kampus.
 */
export const CameraTopToolbar: React.FC<CameraToolbarProps> = ({
  topInset,
  isCompactHeight,
  flashIcon,
  flashLabel,
  isFlashActive,
  showGrid,
  onCycleFlash,
  onToggleGrid,
  onClose,
  campusLabel,
  isCampusDetected,
  onToggleCampusSimulation,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View
      style={[
        styles.cameraFloatingTop,
        { paddingTop: isCompactHeight ? 8 : Math.max(topInset, 14) },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tutup kamera"
        hitSlop={10}
        onPress={onClose}
        style={({ pressed }) => [
          styles.glassCircleBtn,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="close" size={22} color={colors.textOnAccent} />
      </Pressable>

      <View style={styles.glassControlPill}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Mode flash: ${flashLabel}`}
          hitSlop={6}
          onPress={onCycleFlash}
          style={[
            styles.glassPillItem,
            isFlashActive && styles.glassPillItemActive,
          ]}
        >
          <Ionicons name={flashIcon as never} size={15} color={colors.textOnAccent} />
          <Text style={styles.glassPillLabel}>{flashLabel}</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={showGrid ? 'Sembunyikan grid' : 'Tampilkan grid'}
          hitSlop={6}
          onPress={onToggleGrid}
          style={[styles.glassPillItem, showGrid && styles.glassPillItemActive]}
        >
          <Ionicons
            name={showGrid ? 'grid' : 'grid-outline'}
            size={14}
            color={colors.textOnAccent}
          />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ubah sumber lokasi laporan"
        hitSlop={8}
        onPress={onToggleCampusSimulation}
        style={({ pressed }) => [
          styles.campusLockPill,
          pressed && styles.pressed,
        ]}
      >
        <View
          style={[
            styles.liveDot,
            {
              backgroundColor: isCampusDetected
                ? CAMPUS_DETECTED_COLOR
                : CAMPUS_UNKNOWN_COLOR,
            },
          ]}
        />
        <Text style={styles.campusLockText} numberOfLines={1}>
          {campusLabel}
        </Text>
      </Pressable>
    </View>
  );
};

interface CameraStatusBarProps {
  coords: { latitude: number; longitude: number } | null;
  zoom: number;
  onZoomChange: (zoom: number) => void;
}

/** Pil GPS live + pemilih zoom di dasar viewfinder. */
export const CameraStatusBar: React.FC<CameraStatusBarProps> = ({
  coords,
  zoom,
  onZoomChange,
}) => {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.viewfinderBottomBar}>
      <View style={styles.liveGpsPill}>
        <View
          style={[
            styles.liveDot,
            {
              backgroundColor: coords
                ? CAMPUS_DETECTED_COLOR
                : CAMPUS_UNKNOWN_COLOR,
            },
          ]}
        />
        <Text style={styles.liveGpsText} numberOfLines={1}>
          {coords
            ? `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`
            : 'Mencari GPS UMM...'}
        </Text>
      </View>

      <View style={styles.zoomPillRow}>
        {CAMERA_ZOOM_PRESETS.map((preset) => {
          const active = zoom === preset.value;
          return (
            <Pressable
              key={preset.label}
              accessibilityRole="button"
              accessibilityLabel={`Zoom ${preset.label}`}
              accessibilityState={{ selected: active }}
              onPress={() => onZoomChange(preset.value)}
              style={[styles.zoomChip, active && styles.zoomChipActive]}
            >
              <Text
                style={[
                  styles.zoomChipText,
                  active && styles.zoomChipTextActive,
                ]}
              >
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
