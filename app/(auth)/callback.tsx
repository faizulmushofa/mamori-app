import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/auth.style';
import { supabase } from '../../lib/supabase';
import { translateAuthError } from '../../lib/auth/auth.config';

/**
 * Layar callback autentikasi (`mamori://auth/callback`).
 *
 * Menangani dua skenario:
 * 1. Konfirmasi email / magic link Supabase yang membawa `code` (PKCE)
 *    atau `access_token` + `refresh_token` (implicit).
 * 2. Fallback OAuth bila browser mengembalikan URL ke route ini.
 */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const params = useLocalSearchParams<Record<string, string>>();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasHandled = useRef(false);

  useEffect(() => {
    if (hasHandled.current) return;
    hasHandled.current = true;

    const finish = async () => {
      const errorDescription = params.error_description || params.error;
      if (errorDescription) {
        setErrorMessage(translateAuthError(errorDescription));
        return;
      }

      const code = params.code;

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setErrorMessage(translateAuthError(error.message));
          return;
        }
        router.replace('/(tabs)');
        return;
      }

      if (params.access_token && params.refresh_token) {
        const { error } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (error) {
          setErrorMessage(translateAuthError(error.message));
          return;
        }
        router.replace('/(tabs)');
        return;
      }

      // Tanpa parameter: kemungkinan besar email sudah terkonfirmasi
      // dan sesi perlu dibuat ulang lewat login.
      router.replace('/(auth)/login');
    };

    void finish();
  }, [params, router]);

  return (
    <View style={styles.container}>
      <View style={styles.centeredScrollContent}>
        {errorMessage ? (
          <>
            <Ionicons name="alert-circle" size={40} color={colors.danger} />
            <Text style={[styles.pageTitle, { marginTop: 12, textAlign: 'center' }]}>
              Verifikasi Gagal
            </Text>
            <Text style={[styles.pageSubtitle, { textAlign: 'center' }]}>
              {errorMessage}
            </Text>
            <Pressable
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              onPress={() => router.replace('/(auth)/login')}
            >
              <Text style={styles.primaryBtnText}>Kembali ke Halaman Masuk</Text>
            </Pressable>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.textMain} />
            <Text style={[styles.pageSubtitle, { marginTop: 16, textAlign: 'center' }]}>
              Memverifikasi akun Anda…
            </Text>
          </>
        )}
      </View>
    </View>
  );
}
