import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { compactAuthStyles, createStyles } from '../../styles/auth.style';
import { MamoriLogo } from '../../components/common/MamoriLogo';
import { StickySubmitBar } from '../../components/auth/StickySubmitBar';
import { GOOGLE_SIGN_IN_ENABLED } from '../../lib/auth/auth.config';
import { isRunningInExpoGo } from '../../lib/auth/auth.environment';
import { signInWithGoogle, signInWithPassword } from '../../lib/actions/auth.actions';
import { useKeyboardAwareScroll } from '../../hooks/useKeyboardAwareScroll';
import Constants from 'expo-constants';

/** Kunci unik field agar posisi & fokus dapat dilacak. */
type FieldKey = 'email' | 'password';

/**
 * Layar Masuk / Autentikasi Pengguna (PRD F-91)
 * Token & session dienkripsi di hardware expo-secure-store.
 */
export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { authMaxWidth, isCompactHeight } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);

  // Layar pendek memakai spacing & tinggi field yang lebih ringkas.
  const compact = isCompactHeight;
  const c = compact ? compactAuthStyles : null;

  // Google OAuth butuh deep link `mamori://` yang tidak tersedia di Expo Go.
  const inExpoGo = isRunningInExpoGo(Constants.appOwnership ?? null);
  const canUseGoogle = GOOGLE_SIGN_IN_ENABLED && !inExpoGo;

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Jaga field yang difokuskan tetap terlihat di atas keyboard (iOS & Android).
  const {
    scrollRef,
    keyboardPadding,
    isKeyboardVisible,
    handleViewportLayout,
    handleScroll,
    registerField,
    registerFocus,
  } = useKeyboardAwareScroll<FieldKey>({ compensatePadding: true });

  const handleEmailSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Email dan kata sandi wajib diisi.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const result = await signInWithPassword({ email, password });

    setIsLoading(false);

    if (!result.ok) {
      setErrorMessage(result.message);
      return;
    }

    router.replace('/(tabs)');
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    const result = await signInWithGoogle();

    setIsLoading(false);

    if (!result.ok) {
      setErrorMessage(result.message);
      return;
    }

    router.replace('/(tabs)');
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.centeredScrollContent,
          {
            paddingTop: Math.max(insets.top, 20),
            paddingBottom:
              Math.max(insets.bottom, 16) + styles.centeredScrollContent.paddingBottom,
          },
          // Saat keyboard tampil: jangan pusatkan konten, dan beri ruang ekstra
          // sebesar tinggi keyboard untuk Android yang viewport-nya tidak menyusut.
          keyboardPadding > 0 && {
            paddingBottom: keyboardPadding + 32,
            justifyContent: 'flex-start',
          },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        showsVerticalScrollIndicator={false}
        onLayout={handleViewportLayout}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      >
        <View style={{ width: '100%', maxWidth: authMaxWidth, alignSelf: 'center' }}>
        <View style={[styles.brandHeader, c?.brandHeaderCompact]}>
          <MamoriLogo size="lg" />
          <Text style={styles.brandSubtitle}>
            Masuk untuk melaporkan kondisi fasilitas dan memantau jalur aman kampus UMM.
          </Text>
        </View>

        {errorMessage && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.danger} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        <View style={[styles.formStack, c?.formStackCompact]}>
          <View style={[styles.fieldGroup, c?.fieldGroupCompact]} onLayout={registerField('email')}>
            <Text style={[styles.fieldLabel, c?.fieldLabelCompact]}>Email Kampus / Akun</Text>
            <View style={[styles.inputRow, c?.inputRowCompact]}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={colors.textMuted}
              />
              <TextInput
                style={styles.textInput}
                placeholder="nama@webmail.umm.ac.id"
                placeholderTextColor={colors.textLight}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                onFocus={registerFocus('email')}
                returnKeyType="next"
              />
            </View>
          </View>

          <View style={[styles.fieldGroup, c?.fieldGroupCompact]} onLayout={registerField('password')}>
            <Text style={[styles.fieldLabel, c?.fieldLabelCompact]}>Kata Sandi</Text>
            <View style={[styles.inputRow, c?.inputRowCompact]}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={colors.textMuted}
              />
              <TextInput
                style={styles.textInput}
                placeholder="••••••••"
                placeholderTextColor={colors.textLight}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                onFocus={registerFocus('password')}
                returnKeyType="done"
                onSubmitEditing={handleEmailSignIn}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={8}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>
          </View>

          {/* Saat keyboard terbuka, aksi utama dipindah ke sticky bar di bawah. */}
          {!isKeyboardVisible && (
            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                c?.primaryBtnCompact,
                isLoading && styles.disabled,
                pressed && styles.pressed,
              ]}
              disabled={isLoading}
              onPress={handleEmailSignIn}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.textInverse} />
              ) : (
                <Text style={styles.primaryBtnText}>Masuk ke Akun</Text>
              )}
            </Pressable>
          )}

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>ATAU</Text>
            <View style={styles.dividerLine} />
          </View>

          {canUseGoogle ? (
            <Pressable
              style={({ pressed }) => [
                styles.outlineBtn,
                isLoading && styles.disabled,
                pressed && styles.pressed,
              ]}
              disabled={isLoading}
              onPress={handleGoogleSignIn}
            >
              <Ionicons name="logo-google" size={17} color={colors.textMain} />
              <Text style={styles.outlineBtnText}>Lanjutkan dengan Google</Text>
            </Pressable>
          ) : (
            <View style={styles.googleDisabledNotice}>
              <Ionicons name="information-circle-outline" size={15} color={colors.textMuted} />
              <Text style={styles.googleDisabledText}>
                {GOOGLE_SIGN_IN_ENABLED
                  ? 'Masuk dengan Google memerlukan development build (npx expo run:android), tidak tersedia di Expo Go. Gunakan email dan kata sandi kampus.'
                  : 'Masuk dengan Google belum tersedia. Gunakan email dan kata sandi kampus.'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.inlineFooterRow}>
            <Text style={styles.footerPrompt}>Belum terdaftar? </Text>
            <Pressable onPress={() => router.push('/(auth)/register')}>
              <Text style={styles.footerLink}>Daftar Mahasiswa Baru</Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tetap jelajahi sebagai tamu"
            style={({ pressed }) => [styles.guestBtn, pressed && styles.pressed]}
            onPress={() => router.replace('/(tabs)')}
          >
            <Text style={styles.guestBtnText}>Tetap Jelajahi sebagai Tamu</Text>
          </Pressable>
        </View>
        </View>
      </ScrollView>

      {isKeyboardVisible && (
        <StickySubmitBar
          label="Masuk ke Akun"
          onPress={handleEmailSignIn}
          isLoading={isLoading}
          bottomInset={0}
        />
      )}
    </View>
  );
}
