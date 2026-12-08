import React from 'react';
import { View, Text, Modal, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/auth-sheet.style';
import { GOOGLE_SIGN_IN_ENABLED } from '../../lib/auth/auth.config';
import { signInWithGoogle } from '../../lib/actions/auth.actions';

interface AuthSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  /** Callback opsional setelah Google berhasil; default menutup sheet. */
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
  const { colors } = useTheme();
  const { modalMaxWidth } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = React.useState<boolean>(false);

  const handleEmailLogin = () => {
    onClose();
    router.push('/(auth)/login');
  };

  const handleRegister = () => {
    onClose();
    router.push('/(auth)/register');
  };

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    setIsGoogleLoading(true);

    const result = await signInWithGoogle();

    setIsGoogleLoading(false);

    if (!result.ok) {
      setErrorMessage(result.message);
      return;
    }

    if (onGoogleLogin) {
      onGoogleLogin();
    } else {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup panel masuk"
          style={styles.backdrop}
          onPress={onClose}
        />

        <View
          style={[
            styles.sheetContainer,
            {
              paddingBottom: Math.max(insets.bottom, 24),
              maxWidth: modalMaxWidth,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
        >
          <View style={styles.handleBar} />

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          {errorMessage ? (
            <Text style={styles.sheetErrorText} accessibilityRole="alert">
              {errorMessage}
            </Text>
          ) : null}

          <View style={styles.buttonStack}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Masuk dengan email kampus"
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.pressed,
              ]}
              onPress={handleEmailLogin}
            >
              <Ionicons name="mail-outline" size={18} color={colors.textInverse} />
              <Text style={styles.primaryBtnText}>Masuk dengan Email Kampus</Text>
            </Pressable>

            {GOOGLE_SIGN_IN_ENABLED ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Lanjutkan masuk dengan Google"
                accessibilityState={{ disabled: isGoogleLoading }}
                disabled={isGoogleLoading}
                style={({ pressed }) => [
                  styles.outlineBtn,
                  pressed && styles.pressed,
                ]}
                onPress={handleGoogleLogin}
              >
                <Ionicons name="logo-google" size={17} color={colors.textMain} />
                <Text style={styles.outlineBtnText}>
                  {isGoogleLoading ? 'Menghubungkan…' : 'Lanjutkan dengan Google'}
                </Text>
              </Pressable>
            ) : null}

            <View style={styles.registerRow}>
              <Text style={styles.registerPrompt}>Belum punya akun? </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Daftar akun mahasiswa baru"
                onPress={handleRegister}
                hitSlop={8}
              >
                <Text style={styles.registerLink}>Daftar Mahasiswa Baru</Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup dan lanjutkan sebagai tamu"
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
