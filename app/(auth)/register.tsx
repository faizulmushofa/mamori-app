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
 * Layar Pendaftaran Mahasiswa & Sivitas Kampus Baru
 */
export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { authMaxWidth } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);

  const [fullName, setFullName] = useState<string>('');
  const [nim, setNim] = useState<string>('');
  const [faculty, setFaculty] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [role, setRole] = useState<'student' | 'staff'>('student');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignUp = async () => {
    if (
      !fullName.trim() ||
      !nim.trim() ||
      !email.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      setErrorMessage('Seluruh field bertanda bintang (*) wajib diisi.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Kata sandi minimal 6 karakter.');
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage(null);

      const isCampusDomain = email.includes('.ac.id');

      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            nim: nim.trim(),
            faculty: faculty.trim() || 'Fakultas Umum',
            role,
            is_campus_verified: isCampusDomain,
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      Alert.alert(
        'Pendaftaran Berhasil',
        'Akun Anda telah dibuat. Silakan periksa email Anda jika konfirmasi diperlukan, atau langsung masuk.',
        [
          {
            text: 'Masuk Sekarang',
            onPress: () => router.replace('/(auth)/login'),
          },
        ]
      );
    } catch (err: any) {
      setErrorMessage(err.message || 'Terjadi kesalahan sistem.');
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
          styles.scrollContent,
          { paddingTop: Math.max(insets.top, 14) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: '100%', maxWidth: authMaxWidth, alignSelf: 'center' }}>
        <View style={styles.topNavRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={colors.textMain} />
          </Pressable>
          <Text style={styles.navTitle}>Pendaftaran Akun</Text>
          <View style={{ width: 36 }} />
        </View>

        <Text style={styles.pageTitle}>Gabung Sivitas Mamori</Text>
        <Text style={styles.pageSubtitle}>
          Daftarkan akun resmi untuk verifikasi laporan dan partisipasi siaga
          kampus UMM.
        </Text>

        {errorMessage && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.danger} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        <View style={styles.formStack}>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Peran Kampus *</Text>
            <View style={styles.roleRow}>
              <Pressable
                style={[
                  styles.roleChip,
                  role === 'student' && styles.roleChipActive,
                ]}
                onPress={() => setRole('student')}
              >
                <Ionicons
                  name="school-outline"
                  size={16}
                  color={
                    role === 'student' ? colors.textInverse : colors.textMuted
                  }
                />
                <Text
                  style={[
                    styles.roleChipText,
                    role === 'student' && styles.roleChipTextActive,
                  ]}
                >
                  Mahasiswa
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.roleChip,
                  role === 'staff' && styles.roleChipActive,
                ]}
                onPress={() => setRole('staff')}
              >
                <Ionicons
                  name="briefcase-outline"
                  size={16}
                  color={
                    role === 'staff' ? colors.textInverse : colors.textMuted
                  }
                />
                <Text
                  style={[
                    styles.roleChipText,
                    role === 'staff' && styles.roleChipTextActive,
                  ]}
                >
                  Staf / Pengelola
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Nama Lengkap *</Text>
            <TextInput
              style={styles.standaloneInput}
              placeholder="Sesuai kartu mahasiswa / identitas"
              placeholderTextColor={colors.textLight}
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              {role === 'student'
                ? 'NIM (Nomor Induk Mahasiswa) *'
                : 'NIP / ID Staf *'}
            </Text>
            <TextInput
              style={styles.standaloneInput}
              placeholder="Contoh: 202210370311001"
              placeholderTextColor={colors.textLight}
              value={nim}
              onChangeText={setNim}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Fakultas / Unit Kerja</Text>
            <TextInput
              style={styles.standaloneInput}
              placeholder="Contoh: Fakultas Teknik / BAU"
              placeholderTextColor={colors.textLight}
              value={faculty}
              onChangeText={setFaculty}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email Kampus / Aktif *</Text>
            <TextInput
              style={styles.standaloneInput}
              placeholder="nama@webmail.umm.ac.id"
              placeholderTextColor={colors.textLight}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Kata Sandi *</Text>
            <TextInput
              style={styles.standaloneInput}
              placeholder="Minimal 6 karakter"
              placeholderTextColor={colors.textLight}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Konfirmasi Kata Sandi *</Text>
            <TextInput
              style={styles.standaloneInput}
              placeholder="Ulangi kata sandi"
              placeholderTextColor={colors.textLight}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.primaryBtn,
              isLoading && styles.disabled,
              pressed && styles.pressed,
            ]}
            disabled={isLoading}
            onPress={handleSignUp}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={colors.textInverse} />
            ) : (
              <Text style={styles.primaryBtnText}>Daftar Akun Baru</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <View style={styles.inlineFooterRow}>
            <Text style={styles.footerPrompt}>Sudah punya akun? </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Masuk dengan akun yang sudah ada"
              onPress={() => router.push('/(auth)/login')}
            >
              <Text style={styles.footerLink}>Masuk di sini</Text>
            </Pressable>
          </View>
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
