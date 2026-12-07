import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radii, typography } from '../../constants/tokens';

interface AuthSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  onGoogleLogin?: () => void;
}

/**
 * Modal Bottom Sheet Login Minimalis (Deferred Authentication)
 */
export const AuthSheet: React.FC<AuthSheetProps> = ({
  visible,
  onClose,
  title = 'Masuk untuk Melanjutkan',
  subtitle = 'Gunakan akun sivitas kampus untuk memberikan dukungan laporan dan melacak status perbaikan.',
  onGoogleLogin,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleEmailLogin = () => {
    onClose();
    router.push('/(auth)/login');
  };

  const handleRegister = () => {
    onClose();
    router.push('/(auth)/register');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheetContainer,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
        >
          <View style={styles.handleBar} />

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          <View style={styles.buttonStack}>
            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.pressed,
              ]}
              onPress={handleEmailLogin}
            >
              <Ionicons name="mail-outline" size={18} color={colors.textInverse} />
              <Text style={styles.primaryBtnText}>Masuk dengan Email Kampus</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.outlineBtn,
                pressed && styles.pressed,
              ]}
              onPress={onGoogleLogin || handleEmailLogin}
            >
              <Ionicons name="logo-google" size={17} color={colors.textMain} />
              <Text style={styles.outlineBtnText}>Lanjutkan dengan Google</Text>
            </Pressable>

            <View style={styles.registerRow}>
              <Text style={styles.registerPrompt}>Belum punya akun? </Text>
              <Pressable onPress={handleRegister} hitSlop={8}>
                <Text style={styles.registerLink}>Daftar Mahasiswa Baru</Text>
              </Pressable>
            </View>

            <Pressable
              style={({ pressed }) => [styles.guestBtn, pressed && styles.pressed]}
              onPress={onClose}
            >
              <Text style={styles.guestBtnText}>Nanti Saja</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handleBar: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    backgroundColor: colors.borderDark,
    borderRadius: radii.full,
    marginBottom: 18,
  },
  title: {
    fontSize: 19,
    fontWeight: typography.weight.bold,
    color: colors.textMain,
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13.5,
    color: colors.textMuted,
    lineHeight: 20,
    marginBottom: 20,
  },
  buttonStack: {
    width: '100%',
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    height: 46,
    borderRadius: radii.sm,
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: typography.weight.semibold,
    color: colors.textInverse,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    height: 46,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderDark,
    gap: 8,
  },
  outlineBtnText: {
    fontSize: 14,
    fontWeight: typography.weight.semibold,
    color: colors.textMain,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  registerPrompt: {
    fontSize: 13,
    color: colors.textMuted,
  },
  registerLink: {
    fontSize: 13,
    fontWeight: typography.weight.semibold,
    color: colors.verified,
  },
  guestBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  guestBtnText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  pressed: {
    opacity: 0.75,
  },
});
