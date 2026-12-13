import React from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import Animated, {
  type AnimatedStyle,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/report.style';

interface CameraShutterDockProps {
  isLandscape: boolean;
  bottomInset: number;
  rightInset: number;
  contentMaxWidth: number;
  shutterAnimatedStyle: AnimatedStyle<ViewStyle>;
  isCapturing: boolean;
  capturedPhotoUri: string | null;
  onCapture: () => void;
  onOpenComposer: () => void;
  onFlipCamera: () => void;
}

/**
 * Dock bawah mode kamera: thumbnail/lanjut tulis, tombol jepret beranimasi,
 * dan tombol putar kamera. Tata letak menyesuaikan orientasi landscape.
 */
export const CameraShutterDock: React.FC<CameraShutterDockProps> = ({
  isLandscape,
  bottomInset,
  rightInset,
  contentMaxWidth,
  shutterAnimatedStyle,
  isCapturing,
  capturedPhotoUri,
  onCapture,
  onOpenComposer,
  onFlipCamera,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View
      style={[
        styles.shutterDock,
        isLandscape
          ? {
              width: 88 + rightInset,
              paddingTop: 10,
              paddingBottom: 10,
              paddingLeft: 8,
              paddingRight: Math.max(rightInset, 10),
              justifyContent: 'center',
            }
          : {
              paddingTop: 14,
              paddingBottom: Math.max(bottomInset, 14) + 4,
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
            : { maxWidth: contentMaxWidth, alignSelf: 'center' },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lanjut tulis laporan"
          onPress={onOpenComposer}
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

        <Animated.View style={shutterAnimatedStyle}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ambil foto bukti"
            accessibilityState={{ busy: isCapturing }}
            onPress={onCapture}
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
          onPress={onFlipCamera}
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
  );
};
