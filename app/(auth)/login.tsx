import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { createStyles } from '../../styles/auth.style';
import { supabase } from '../../lib/supabase';

/**
 * Layar Masuk / Autentikasi Pengguna (PRD F-91)
 * Token & session dienkripsi di hardware expo-secure-store.
 */
export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { authMaxWidth } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleEmailSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Email dan kata sandi wajib diisi.');
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage(null);

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(
          error.message || 'Gagal masuk. Periksa kembali kredensial Anda.'
        );
        return;
      }

      router.replace('/(tabs)');
    } catch (err: any) {
      setErrorMessage(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'mamori://auth/callback',
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (data?.url) {
        Alert.alert(
          'Google Sign-In',
          'Mengarahkan ke akun Google untuk otentikasi aman...'
        );
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menginisiasi Google OAuth.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={[
          styles.centeredScrollContent,
          { paddingTop: Math.max(insets.top, 20) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: '100%', maxWidth: authMaxWidth, alignSelf: 'center' }}>
        <View style={styles.brandHeader}>
          <View style={styles.logoBox}>
            <Ionicons
              name="shield-checkmark"
              size={28}
              color={colors.textInverse}
            />
          </View>
          <Text style={styles.brandWordmark}>Mamori</Text>
          <Text style={styles.brandSubtitle}>
            Pelaporan Infrastruktur & Kesiapsiagaan Kampus UMM
          </Text>
        </View>

        {errorMessage && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.danger} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        <View style={styles.formStack}>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email Kampus / Akun</Text>
            <View style={styles.inputRow}>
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
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Kata Sandi</Text>
            <View style={styles.inputRow}>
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

          <Pressable
            style={({ pressed }) => [
              styles.primaryBtn,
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

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>ATAU</Text>
            <View style={styles.dividerLine} />
          </View>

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
    </KeyboardAvoidingView>
  );
}
