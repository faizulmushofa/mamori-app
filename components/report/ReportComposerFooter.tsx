import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/report.style';

interface ReportComposerFooterProps {
  isOnline: boolean;
  isSubmitting: boolean;
  onSaveDraft: () => void;
  onSubmit: () => void;
}

/**
 * Pasangan aksi komposer: simpan draf offline & bagikan/antrekan laporan.
 * Dipakai pada footer tetap (portrait) maupun kolom kiri split composer.
 */
export const ReportComposerFooter: React.FC<ReportComposerFooterProps> = ({
  isOnline,
  isSubmitting,
  onSaveDraft,
  onSubmit,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Simpan draf offline"
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        style={({ pressed }) => [
          styles.draftOutlineBtn,
          pressed && styles.pressed,
        ]}
        onPress={onSaveDraft}
      >
        <Ionicons name="bookmark-outline" size={16} color={colors.textMain} />
        <Text style={styles.draftOutlineText}>Simpan Draf</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isOnline ? 'Bagikan ke feed' : 'Simpan dan auto-sync'}
        accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
        disabled={isSubmitting}
        style={({ pressed }) => [
          styles.publishSolidBtn,
          pressed && styles.pressed,
        ]}
        onPress={onSubmit}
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
};

interface ReportComposerHeaderBarProps {
  paddingTop: number;
  paddingBottom: number;
  paddingLeft: number;
  paddingRight: number;
  isOnline: boolean;
  isSubmitting: boolean;
  onBack: () => void;
  onSubmit: () => void;
}

/** Header "Postingan Baru" dengan tombol kembali & aksi bagikan ringkas. */
export const ReportComposerHeaderBar: React.FC<
  ReportComposerHeaderBarProps
> = ({
  paddingTop,
  paddingBottom,
  paddingLeft,
  paddingRight,
  isOnline,
  isSubmitting,
  onBack,
  onSubmit,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View
      style={[
        styles.composerHeader,
        { paddingTop, paddingBottom, paddingLeft, paddingRight },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Kembali ke kamera"
        hitSlop={8}
        onPress={onBack}
        style={styles.headerBackBtn}
      >
        <Ionicons name="arrow-back" size={22} color={colors.textMain} />
      </Pressable>

      <Text style={styles.composerHeaderTitle}>Postingan Baru</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isOnline ? 'Bagikan laporan ke feed' : 'Antrekan laporan'}
        accessibilityState={{ disabled: isSubmitting }}
        disabled={isSubmitting}
        onPress={onSubmit}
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
  );
};
