import * as ExpoCrypto from 'expo-crypto';
import { createClient } from '@supabase/supabase-js';
import { secureStoreAdapter } from './actions/secureStore.actions';

/**
 * Polyfill WebCrypto (`crypto.getRandomValues` & `crypto.subtle.digest`) berbasis
 * native `expo-crypto` pada Hermes React Native agar PKCE OAuth Supabase menggunakan
 * SHA-256 penuh tanpa peringatan fallback ke `plain`.
 */
function ensureWebCryptoPolyfill(): void {
  try {
    const g = globalThis as typeof globalThis & { crypto?: Crypto };
    if (!g.crypto) {
      (g as { crypto: unknown }).crypto = {};
    }
    const c = g.crypto as Crypto & { subtle?: SubtleCrypto };

    if (typeof c.getRandomValues !== 'function') {
      c.getRandomValues = <T extends ArrayBufferView | null>(array: T): T => {
        if (array) {
          ExpoCrypto.getRandomValues(array as unknown as Uint8Array);
        }
        return array;
      };
    }

    if (!c.subtle || typeof c.subtle.digest !== 'function') {
      (c as { subtle: Partial<SubtleCrypto> }).subtle = {
        ...c.subtle,
        digest: async (algorithm: AlgorithmIdentifier, data: BufferSource) => {
          const algoName = (
            typeof algorithm === 'string' ? algorithm : algorithm.name
          ).toUpperCase();
          const expoAlgo =
            algoName === 'SHA-256'
              ? ExpoCrypto.CryptoDigestAlgorithm.SHA256
              : algoName === 'SHA-384'
              ? ExpoCrypto.CryptoDigestAlgorithm.SHA384
              : algoName === 'SHA-512'
              ? ExpoCrypto.CryptoDigestAlgorithm.SHA512
              : ExpoCrypto.CryptoDigestAlgorithm.SHA1;
          return await ExpoCrypto.digest(expoAlgo, data);
        },
      };
    }
  } catch {
    // Biarkan fallback bawaan bila berjalan di luar runtime native/web standar
  }
}

ensureWebCryptoPolyfill();

const rawSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const rawSupabaseKey = (
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(rawSupabaseUrl && rawSupabaseKey);

if (!isSupabaseConfigured) {
  console.error(
    '[MAMORI] EXPO_PUBLIC_SUPABASE_URL atau EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY belum diset. Aplikasi berjalan dalam mode fallback offline.'
  );
}

const supabaseUrl = rawSupabaseUrl || 'https://placeholder.supabase.co';
const supabaseKey = rawSupabaseKey || 'placeholder-anon-key';

/**
 * Klien Supabase MAMORI dengan adapter autentikasi aman expo-secure-store.
 * Memenuhi kriteria Sub-CPMK 8 & PRD F-91 (hardware-backed secure encryption).
 */
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: secureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    // Native menangani deep link sendiri lewat expo-web-browser (lihat auth.actions).
    detectSessionInUrl: false,
    // PKCE wajib untuk OAuth di aplikasi mobile: kode ditukar eksplisit
    // dengan exchangeCodeForSession agar token tidak terekspos di URL.
    flowType: 'pkce',
  },
});
