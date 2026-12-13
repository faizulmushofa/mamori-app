import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { compactAuthStyles, createStyles } from '../../styles/auth.style';
import { signUpWithPassword } from '../../lib/actions/auth.actions';
import { useKeyboardAwareScroll } from '../../hooks/useKeyboardAwareScroll';
import { StickySubmitBar } from '../../components/auth/StickySubmitBar';

/** Kunci unik setiap field agar posisi & fokus dapat dilacak. */
type FieldKey = 'fullName' | 'nim' | 'faculty' | 'email' | 'password' | 'confirmPassword';

/** Jumlah langkah pendaftaran. */
const TOTAL_STEPS = 2;

/**
 * Layar Pendaftaran Mahasiswa & Sivitas Kampus Baru
 *
 * Dipecah menjadi 2 langkah agar di layar pendek (compact) field yang sedang
 * diketik tidak tertutup keyboard: setiap langkah memuat maksimal 3–4 field
 * sehingga seluruhnya muat di area pandang di atas keyboard.
 */
export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { authMaxWidth, isCompactHeight } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);

  // Layar pendek memakai spacing & tinggi field yang lebih ringkas.
  const compact = isCompactHeight;
  const c = compact ? compactAuthStyles : null;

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

  const [step, setStep] = useState<1 | 2>(1);

  const [fullName, setFullName] = useState<string>('');
  const [nim, setNim] = useState<string>('');
  const [faculty, setFaculty] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [role, setRole] = useState<'student' | 'staff'>('student');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Toggle tampilkan/sembunyikan kata sandi (terpisah per field).
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  /** Pindah langkah sambil mereset pesan galat dan posisi scroll. */
  const goToStep = (next: 1 | 2) => {
    setErrorMessage(null);
    setStep(next);
    setShowPassword(false);
    setShowConfirmPassword(false);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  /** Validasi langkah 1 saja, lalu lanjut ke langkah 2. */
  const handleNextStep = () => {
    if (!fullName.trim()) {
      setErrorMessage('Nama lengkap wajib diisi.');
      return;
    }

    if (!nim.trim()) {
      setErrorMessage(
        role === 'student' ? 'NIM wajib diisi.' : 'NIP / ID Staf wajib diisi.'
      );
      return;
    }

    goToStep(2);
  };

  /** Tombol kembali: ke langkah 1, atau keluar layar dari langkah 1. */
  const handleBack = () => {
    if (step === 2) {
      goToStep(1);
      return;
    }

    router.back();
  };

  /** Validasi langkah 2 lalu kirim pendaftaran. */
  const handleSignUp = async () => {
    if (!email.trim() || !password.trim() || !confirmPassword.trim()) {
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

      const result = await signUpWithPassword({
        email,
        password,
        fullName,
        nim,
        faculty,
        role,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      if (result.data.hasSession) {
        // Konfirmasi email dimatikan di Supabase: sesi langsung terbentuk.
        router.replace('/(tabs)');
        return;
      }

      Alert.alert(
        'Pendaftaran Berhasil',
        `Akun ${result.data.email} telah dibuat. Buka tautan verifikasi yang kami kirim ke email kampus Anda, lalu masuk kembali.`,
        [
          {
            text: 'Masuk Sekarang',
            onPress: () => router.replace('/(auth)/login'),
          },
        ]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const isLastStep = step === TOTAL_STEPS;

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 14),
            paddingBottom:
              Math.max(insets.bottom, 16) + styles.scrollContent.paddingBottom,
          },
          // Android di Expo Go: viewport tidak menyusut saat keyboard tampil,
          // jadi konten diberi ruang ekstra sebesar tinggi keyboard.
          keyboardPadding > 0 && { paddingBottom: keyboardPadding + 32 },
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
        <View style={[styles.topNavRow, c?.topNavRowCompact]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            onPress={handleBack}
          >
            <Ionicons name="arrow-back" size={22} color={colors.textMain} />
          </Pressable>
          <Text style={styles.navTitle}>Pendaftaran Akun</Text>
          <View style={{ width: 36 }} />
        </View>

        <Text style={[styles.pageTitle, c?.pageTitleCompact]}>Gabung Sivitas Mamori</Text>
        <Text style={[styles.pageSubtitle, c?.pageSubtitleCompact]}>
          {step === 1
            ? 'Langkah pertama: lengkapi identitas kampus Anda.'
            : 'Langkah terakhir: buat email kampus dan kata sandi akun.'}
        </Text>

        <View style={[styles.stepHeader, c?.stepHeaderCompact]}>
          <Text style={[styles.stepLabel, c?.stepLabelCompact]}>
            LANGKAH {step} DARI {TOTAL_STEPS}
          </Text>
          <View style={styles.stepTrack}>
            {Array.from({ length: TOTAL_STEPS }, (_, index) => (
              <View
                key={`step-segment-${index + 1}`}
                style={[
                  styles.stepSegment,
                  index < step && styles.stepSegmentActive,
                ]}
              />
            ))}
          </View>
        </View>

        {errorMessage && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.danger} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        <View style={[styles.formStack, c?.formStackCompact]}>
          {step === 1 && (
            <>
              <View style={[styles.fieldGroup, c?.fieldGroupCompact]}>
                <Text style={[styles.fieldLabel, c?.fieldLabelCompact]}>Peran Kampus *</Text>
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

              <View
                style={[styles.fieldGroup, c?.fieldGroupCompact]}
                onLayout={registerField('fullName')}
              >
                <Text style={[styles.fieldLabel, c?.fieldLabelCompact]}>Nama Lengkap *</Text>
                <TextInput
                  style={[styles.standaloneInput, c?.standaloneInputCompact]}
                  placeholder="Sesuai kartu mahasiswa / identitas"
                  placeholderTextColor={colors.textLight}
                  value={fullName}
                  onChangeText={setFullName}
                  onFocus={registerFocus('fullName')}
                  returnKeyType="next"
                />
              </View>

              <View
                style={[styles.fieldGroup, c?.fieldGroupCompact]}
                onLayout={registerField('nim')}
              >
                <Text style={[styles.fieldLabel, c?.fieldLabelCompact]}>
                  {role === 'student'
                    ? 'NIM (Nomor Induk Mahasiswa) *'
                    : 'NIP / ID Staf *'}
                </Text>
                <TextInput
                  style={[styles.standaloneInput, c?.standaloneInputCompact]}
                  placeholder="Contoh: 202210370311001"
                  placeholderTextColor={colors.textLight}
                  value={nim}
                  onChangeText={setNim}
                  keyboardType="numeric"
                  onFocus={registerFocus('nim')}
                  returnKeyType="next"
                />
              </View>

              <View
                style={[styles.fieldGroup, c?.fieldGroupCompact]}
                onLayout={registerField('faculty')}
              >
                <Text style={[styles.fieldLabel, c?.fieldLabelCompact]}>
                  Fakultas / Unit Kerja
                </Text>
                <TextInput
                  style={[styles.standaloneInput, c?.standaloneInputCompact]}
                  placeholder="Contoh: Fakultas Teknik / BAU"
                  placeholderTextColor={colors.textLight}
                  value={faculty}
                  onChangeText={setFaculty}
                  onFocus={registerFocus('faculty')}
                  returnKeyType="done"
                  onSubmitEditing={handleNextStep}
                />
              </View>
            </>
          )}

          {step === 2 && (
            <>
              <View
                style={[styles.fieldGroup, c?.fieldGroupCompact]}
                onLayout={registerField('email')}
              >
                <Text style={[styles.fieldLabel, c?.fieldLabelCompact]}>
                  Email Kampus / Aktif *
                </Text>
                <TextInput
                  style={[styles.standaloneInput, c?.standaloneInputCompact]}
                  placeholder="nama@webmail.umm.ac.id"
                  placeholderTextColor={colors.textLight}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onFocus={registerFocus('email')}
                  returnKeyType="next"
                />
              </View>

              <View
                style={[styles.fieldGroup, c?.fieldGroupCompact]}
                onLayout={registerField('password')}
              >
                <Text style={[styles.fieldLabel, c?.fieldLabelCompact]}>Kata Sandi *</Text>
                <View style={[styles.inputRow, c?.inputRowCompact]}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={18}
                    color={colors.textMuted}
                  />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Minimal 6 karakter"
                    placeholderTextColor={colors.textLight}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    onFocus={registerFocus('password')}
                    returnKeyType="next"
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                    }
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

              <View
                style={[styles.fieldGroup, c?.fieldGroupCompact]}
                onLayout={registerField('confirmPassword')}
              >
                <Text style={[styles.fieldLabel, c?.fieldLabelCompact]}>
                  Konfirmasi Kata Sandi *
                </Text>
                <View style={[styles.inputRow, c?.inputRowCompact]}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={18}
                    color={colors.textMuted}
                  />
                  <TextInput
                    style={styles.textInput}
                    placeholder="Ulangi kata sandi"
                    placeholderTextColor={colors.textLight}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    onFocus={registerFocus('confirmPassword')}
                    returnKeyType="done"
                    onSubmitEditing={handleSignUp}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      showConfirmPassword
                        ? 'Sembunyikan konfirmasi kata sandi'
                        : 'Tampilkan konfirmasi kata sandi'
                    }
                    onPress={() => setShowConfirmPassword((prev) => !prev)}
                    hitSlop={8}
                  >
                    <Ionicons
                      name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={colors.textMuted}
                    />
                  </Pressable>
                </View>
              </View>
            </>
          )}

          {/* Tombol inline disembunyikan saat keyboard terbuka: digantikan
              sticky bar agar tetap terjangkau tanpa menggulir ke dasar. */}
          {!isKeyboardVisible && (
            <>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryBtn,
                  c?.primaryBtnCompact,
                  isLoading && styles.disabled,
                  pressed && styles.pressed,
                ]}
                disabled={isLoading}
                onPress={isLastStep ? handleSignUp : handleNextStep}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color={colors.textInverse} />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {isLastStep ? 'Daftar Akun Baru' : 'Lanjut'}
                  </Text>
                )}
              </Pressable>

              {step === 2 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Kembali ke langkah sebelumnya"
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    c?.primaryBtnCompact,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => goToStep(1)}
                >
                  <Ionicons name="chevron-back" size={16} color={colors.textMain} />
                  <Text style={styles.secondaryBtnText}>Kembali</Text>
                </Pressable>
              )}
            </>
          )}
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

      {isKeyboardVisible && (
        <StickySubmitBar
          label={isLastStep ? 'Daftar Akun Baru' : 'Lanjut'}
          onPress={isLastStep ? handleSignUp : handleNextStep}
          isLoading={isLoading}
          bottomInset={0}
        />
      )}
    </View>
  );
}
