import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { font, radii, shadows, spacing } from '../../styles/theme';

interface StickySubmitBarProps {
  /** Label tombol utama. */
  label: string;
  onPress: () => void;
  isLoading?: boolean;
  disabled?: boolean;
  /** Padding bawah agar tidak menempel ke home indicator. */
  bottomInset?: number;
  /** Ikon opsional di kiri label. */
  icon?: keyof typeof Ionicons.glyphMap;
}

/**
 * Tombol submit yang menempel di dasar area pandang (di atas keyboard).
 *
 * Dipakai saat keyboard terbuka pada layar pendek: field yang difokuskan
 * digulir ke atas keyboard, sementara aksi utama tetap terjangkau tanpa
 * perlu menggulir ke dasar formulir.
 */
export const StickySubmitBar: React.FC<StickySubmitBarProps> = ({
  label,
  onPress,
  isLoading = false,
  disabled = false,
  bottomInset = 0,
  icon,
}) => {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.hairline,
          paddingBottom: Math.max(bottomInset, 10),
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled || isLoading, busy: isLoading }}
        disabled={disabled || isLoading}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.primary },
          (disabled || isLoading) && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={colors.textInverse} />
        ) : (
          <>
            {icon ? (
              <Ionicons name={icon} size={17} color={colors.textInverse} />
            ) : null}
            <Text style={[styles.label, { color: colors.textInverse }]}>
              {label}
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.xxl,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    ...shadows.md,
  },
  button: {
    height: 46,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: {
    ...font.semibold,
    fontSize: 14.5,
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.85,
  },
});
