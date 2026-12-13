/**
 * Konfigurasi terpusat autentikasi MAMORI.
 *
 * Modul ini sengaja bebas dari dependensi React Native / Supabase agar dapat
 * diuji langsung dengan `node --test` (lihat tests/auth.test.ts).
 */

/** Metode masuk yang tersedia di aplikasi. */
export type AuthMethod = 'password' | 'google';

/** Domain email yang dianggap sebagai sivitas kampus terverifikasi. */
export const CAMPUS_EMAIL_DOMAINS = [
  'umm.ac.id',
  'webmail.umm.ac.id',
  'mhs.umm.ac.id',
  'student.umm.ac.id',
  'staff.umm.ac.id',
] as const;

/**
 * Gerbang Google Sign-In.
 *
 * Google OAuth belum diaktifkan. Ubah `GOOGLE_SIGN_IN_ENABLED` menjadi `true`
 * (atau set `EXPO_PUBLIC_GOOGLE_SIGN_IN_ENABLED=true` pada .env) setelah:
 *   1. Provider Google diaktifkan di Supabase Dashboard.
 *   2. Redirect URL `mamori://auth/callback` didaftarkan pada URL Configuration.
 *   3. Client ID/Secret Google diisi pada provider Supabase.
 *
 * PENTING — jangan tertukar:
 * Google Cloud Console memakai redirect URI callback SUPABASE:
 *   https://sufgdgoiuibnnenvuhon.supabase.co/auth/v1/callback
 * Itu BUKAN endpoint "OAuth Endpoints" di Dashboard Supabase
 * (/auth/v1/oauth/authorize, /auth/v1/oauth/token). Endpoint tersebut adalah
 * Supabase sebagai Identity Provider untuk pihak ketiga dan tidak dipakai app.
 * Panduan lengkap: docs/AUTH.md
 *
 * `EXPO_PUBLIC_ENFORCE_CAMPUS_EMAIL` mengatur apakah email Google di luar
 * `CAMPUS_EMAIL_DOMAINS` ditolak saat login.
 */
const rawFlag = process.env.EXPO_PUBLIC_GOOGLE_SIGN_IN_ENABLED;
const rawEnforceCampus = process.env.EXPO_PUBLIC_ENFORCE_CAMPUS_EMAIL;

export const GOOGLE_SIGN_IN_ENABLED: boolean = rawFlag === 'true';

/** Default: verifikasi domain WAJIB aktif ketika Google Sign-In dinyalakan. */
export const ENFORCE_CAMPUS_EMAIL: boolean =
  rawEnforceCampus === undefined || rawEnforceCampus === ''
    ? true
    : rawEnforceCampus === 'true';

/** Deep link tujuan callback OAuth (harus terdaftar di Supabase Dashboard). */
export const AUTH_CALLBACK_PATH = 'auth/callback';
export const AUTH_CALLBACK_URL = 'mamori://auth/callback';

/** Apakah sebuah metode masuk boleh ditampilkan/dipakai saat ini. */
export function isAuthMethodEnabled(method: AuthMethod): boolean {
  if (method === 'google') return GOOGLE_SIGN_IN_ENABLED;
  return true;
}

/** Daftar metode masuk yang aktif (dipakai UI agar tidak menampilkan tombol mati). */
export function getEnabledAuthMethods(): AuthMethod[] {
  return (['password', 'google'] as AuthMethod[]).filter(isAuthMethodEnabled);
}

/** Ekstrak domain dari alamat email, dinormalisasi ke huruf kecil. */
export function extractEmailDomain(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.lastIndexOf('@');
  if (at <= 0 || at === trimmed.length - 1) return null;

  const domain = trimmed.slice(at + 1);
  // Tolak domain yang tidak valid secara bentuk (spasi, tanpa titik, dsb).
  if (domain.includes(' ') || !domain.includes('.')) return null;
  return domain;
}

/**
 * Cek apakah email berasal dari domain kampus yang diizinkan.
 * Pencocokan dilakukan pada domain persis (bukan substring) agar
 * `umm.ac.id.evil.com` tidak lolos.
 */
export function isCampusEmail(email: string): boolean {
  const domain = extractEmailDomain(email);
  if (!domain) return false;
  return (CAMPUS_EMAIL_DOMAINS as readonly string[]).includes(domain);
}

/** Pesan penolakan standar untuk email non-kampus. */
export const CAMPUS_EMAIL_REJECTED_MESSAGE =
  'Akun Google harus menggunakan email kampus UMM (@umm.ac.id / @webmail.umm.ac.id / @mhs.umm.ac.id).';

export type CampusGateResult =
  | { allowed: true }
  | { allowed: false; reason: 'disabled' | 'domain' };

/**
 * Gerbang akhir sebelum sesi Google diterima.
 * - Google Sign-In harus aktif.
 * - Jika ENFORCE_CAMPUS_EMAIL, email wajib dari domain kampus.
 */
export function canAcceptGoogleAccount(
  email: string | null | undefined,
  options: { enabled?: boolean; enforceCampus?: boolean } = {}
): CampusGateResult {
  const enabled = options.enabled ?? GOOGLE_SIGN_IN_ENABLED;
  const enforceCampus = options.enforceCampus ?? ENFORCE_CAMPUS_EMAIL;

  if (!enabled) return { allowed: false, reason: 'disabled' };
  if (!enforceCampus) return { allowed: true };
  if (!email) return { allowed: false, reason: 'domain' };
  return isCampusEmail(email) ? { allowed: true } : { allowed: false, reason: 'domain' };
}

/** Terjemahkan error Supabase Auth menjadi pesan Bahasa Indonesia yang ramah. */
export function translateAuthError(message: string | null | undefined): string {
  const msg = (message || '').toLowerCase();

  if (!msg) return 'Terjadi kesalahan. Silakan coba lagi.';
  if (msg.includes('invalid login credentials'))
    return 'Email atau kata sandi salah. Periksa kembali kredensial Anda.';
  if (msg.includes('email not confirmed'))
    return 'Email belum dikonfirmasi. Periksa kotak masuk untuk tautan verifikasi.';
  if (msg.includes('user already registered'))
    return 'Email sudah terdaftar. Silakan masuk atau gunakan fitur lupa kata sandi.';
  if (msg.includes('password should be at least'))
    return 'Kata sandi terlalu pendek. Minimal 6 karakter.';
  if (msg.includes('unable to validate email address') || msg.includes('invalid email'))
    return 'Format email tidak valid.';
  if (msg.includes('email rate limit') || msg.includes('over_email_send_rate_limit'))
    return 'Terlalu banyak percobaan email. Tunggu beberapa menit lalu coba lagi.';
  if (msg.includes('signups not allowed'))
    return 'Pendaftaran akun baru sedang dinonaktifkan. Hubungi admin kampus.';
  if (msg.includes('network') || msg.includes('fetch'))
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.';
  if (msg.includes('provider is not enabled'))
    return 'Metode masuk ini belum diaktifkan. Gunakan email dan kata sandi.';

  return message || 'Terjadi kesalahan. Silakan coba lagi.';
}
