import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import Constants from 'expo-constants';
import { makeRedirectUri } from 'expo-auth-session';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import {
  AUTH_CALLBACK_PATH,
  CAMPUS_EMAIL_REJECTED_MESSAGE,
  ENFORCE_CAMPUS_EMAIL,
  GOOGLE_SIGN_IN_ENABLED,
  canAcceptGoogleAccount,
  translateAuthError,
} from '../auth/auth.config';
import { getGoogleSignInEnvironmentBlock } from '../auth/auth.environment';

/** Diperlukan pada platform web agar popup OAuth dapat ditutup. */
WebBrowser.maybeCompleteAuthSession();

export type AuthResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; needsEmailConfirmation?: boolean };

/**
 * URL redirect OAuth. Menggunakan skema `mamori` dari app.json sehingga
 * menghasilkan `mamori://auth/callback` pada development/standalone build.
 * URL ini WAJIB didaftarkan pada Supabase Dashboard → Authentication → URL Configuration.
 */
export const getAuthRedirectUri = (): string =>
  makeRedirectUri({ scheme: 'mamori', path: AUTH_CALLBACK_PATH });

export interface PasswordSignInInput {
  email: string;
  password: string;
}

/** Masuk dengan email + kata sandi (metode utama, selalu aktif). */
export async function signInWithPassword({
  email,
  password,
}: PasswordSignInInput): Promise<AuthResult<Session>> {
  const trimmedEmail = email.trim();

  if (!trimmedEmail || !password) {
    return { ok: false, message: 'Email dan kata sandi wajib diisi.' };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    if (error) {
      return { ok: false, message: translateAuthError(error.message) };
    }

    if (!data.session) {
      return {
        ok: false,
        message:
          'Sesi tidak terbentuk. Pastikan email sudah dikonfirmasi, lalu coba masuk kembali.',
        needsEmailConfirmation: true,
      };
    }

    return { ok: true, data: data.session };
  } catch (err) {
    return {
      ok: false,
      message: translateAuthError(err instanceof Error ? err.message : null),
    };
  }
}

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  nim: string;
  faculty?: string;
  role: 'student' | 'staff';
}

/**
 * Daftar akun baru dengan email + kata sandi.
 * Catatan keamanan: `is_campus_verified` TIDAK dikirim dari client karena
 * metadata user dapat diubah sendiri; verifikasi kampus ditentukan server.
 */
export async function signUpWithPassword({
  email,
  password,
  fullName,
  nim,
  faculty,
  role,
}: SignUpInput): Promise<AuthResult<{ hasSession: boolean; email: string }>> {
  const trimmedEmail = email.trim();

  try {
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          nim: nim.trim(),
          faculty: (faculty || '').trim() || 'Fakultas Umum',
          role,
        },
      },
    });

    if (error) {
      return { ok: false, message: translateAuthError(error.message) };
    }

    // Supabase mengembalikan user tanpa session bila konfirmasi email aktif.
    return {
      ok: true,
      data: { hasSession: Boolean(data.session), email: trimmedEmail },
    };
  } catch (err) {
    return {
      ok: false,
      message: translateAuthError(err instanceof Error ? err.message : null),
    };
  }
}

/** Ambil parameter dari URL callback (query maupun fragment). */
function parseCallbackParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const urlObj = new URL(url);
  const collect = (raw: string) => {
    raw
      .split('&')
      .filter(Boolean)
      .forEach((pair) => {
        const [key, value = ''] = pair.split('=');
        if (!key) return;
        params[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, ' '));
      });
  };

  collect(urlObj.search.replace(/^\?/, ''));
  collect(urlObj.hash.replace(/^#/, ''));
  return params;
}

/** Tukar `code` hasil PKCE menjadi sesi, atau pasang token implisit bila ada. */
async function createSessionFromUrl(url: string): Promise<AuthResult<Session | null>> {
  let params: Record<string, string>;
  try {
    params = parseCallbackParams(url);
  } catch {
    return { ok: false, message: 'Tautan autentikasi tidak valid.' };
  }

  const errorDescription = params.error_description || params.error;
  if (errorDescription) {
    return { ok: false, message: translateAuthError(errorDescription) };
  }

  // Alur PKCE (default Supabase v2): tukar authorization code.
  if (params.code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) return { ok: false, message: translateAuthError(error.message) };
    return { ok: true, data: data.session };
  }

  // Fallback alur implisit (token pada fragment).
  if (params.access_token && params.refresh_token) {
    const { data, error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) return { ok: false, message: translateAuthError(error.message) };
    return { ok: true, data: data.session };
  }

  return { ok: false, message: 'Tautan autentikasi tidak memuat kode sesi.' };
}

/**
 * Login Google OAuth lengkap: buka browser, tangkap deep link, tukar kode,
 * lalu validasi domain email kampus sebelum sesi diterima.
 *
 * Saat `GOOGLE_SIGN_IN_ENABLED` bernilai false, fungsi ini menolak lebih awal
 * sehingga UI tidak pernah membuka browser.
 */
export async function signInWithGoogle(): Promise<AuthResult<Session>> {
  if (!GOOGLE_SIGN_IN_ENABLED) {
    return {
      ok: false,
      message: 'Masuk dengan Google belum diaktifkan. Gunakan email dan kata sandi.',
    };
  }

  // Expo Go tidak dapat menerima deep link `mamori://`, jadi hentikan lebih awal
  // daripada membuka browser yang pasti berakhir dengan kegagalan OAuth.
  const environmentBlock = getGoogleSignInEnvironmentBlock(
    Constants.appOwnership ?? null
  );
  if (environmentBlock) {
    return { ok: false, message: environmentBlock };
  }

  const redirectTo = getAuthRedirectUri();

  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    });

    if (error) return { ok: false, message: translateAuthError(error.message) };
    if (!data?.url) {
      return { ok: false, message: 'URL otentikasi Google tidak tersedia.' };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

    if (result.type !== 'success' || !result.url) {
      return {
        ok: false,
        message:
          result.type === 'cancel'
            ? 'Masuk dengan Google dibatalkan.'
            : 'Masuk dengan Google tidak dapat diselesaikan.',
      };
    }

    const sessionResult = await createSessionFromUrl(result.url);
    if (!sessionResult.ok) return sessionResult;

    const session = sessionResult.data;

    // Gerbang verifikasi domain email kampus.
    const gate = canAcceptGoogleAccount(session?.user?.email, {
      enabled: GOOGLE_SIGN_IN_ENABLED,
      enforceCampus: ENFORCE_CAMPUS_EMAIL,
    });

    if (!gate.allowed) {
      await supabase.auth.signOut();
      return {
        ok: false,
        message:
          gate.reason === 'disabled'
            ? 'Masuk dengan Google belum diaktifkan.'
            : CAMPUS_EMAIL_REJECTED_MESSAGE,
      };
    }

    return { ok: true, data: session as Session };
  } catch (err) {
    return {
      ok: false,
      message: translateAuthError(err instanceof Error ? err.message : null),
    };
  }
}

/**
 * Ambil URL deep link yang membuka aplikasi (mis. konfirmasi email Supabase).
 * Mengembalikan sesi bila URL tersebut merupakan callback autentikasi.
 */
export async function handleAuthDeepLink(url: string | null): Promise<AuthResult<Session | null> | null> {
  if (!url || !url.includes(AUTH_CALLBACK_PATH)) return null;
  return createSessionFromUrl(url);
}

/** Dipakai halaman callback berbasis route Expo Router. */
export const authDeepLinkUtils = { createSessionFromUrl, parseCallbackParams, Linking };
