/**
 * Deteksi lingkungan runtime (Expo Go vs development/standalone build).
 *
 * Modul ini sengaja menerima `appOwnership` sebagai parameter agar logikanya
 * murni dan dapat diuji dengan `node --test` (lihat tests/auth.test.ts).
 */

/**
 * Apakah aplikasi berjalan di dalam Expo Go.
 *
 * Nilai `Constants.appOwnership`:
 * - `'expo'`     → Expo Go (skema URL `exp://`, bukan `mamori://`)
 * - `'standalone'` → build standalone / development build
 * - `'guest'`    → Expo Go versi lama
 * - `null` / undefined → development build modern (SDK 49+)
 */
export function isRunningInExpoGo(appOwnership: string | null | undefined): boolean {
  return appOwnership === 'expo' || appOwnership === 'guest';
}

/**
 * Alasan Google Sign-In tidak dapat dipakai pada lingkungan saat ini,
 * atau `null` bila tidak ada penghalang lingkungan.
 *
 * Deep link `mamori://auth/callback` hanya terdaftar pada development atau
 * standalone build. Di Expo Go, `makeRedirectUri` menghasilkan `exp://…` yang
 * tidak dapat didaftarkan sebagai Redirect URL di Supabase Dashboard, sehingga
 * alur OAuth pasti gagal. Lebih baik dicegah sebelum browser dibuka.
 */
export function getGoogleSignInEnvironmentBlock(
  appOwnership: string | null | undefined
): string | null {
  if (isRunningInExpoGo(appOwnership)) {
    return (
      'Masuk dengan Google memerlukan development build (npx expo run:android). ' +
      'Di Expo Go, tautan balik mamori://auth/callback tidak tersedia. ' +
      'Untuk sementara gunakan email dan kata sandi kampus.'
    );
  }

  return null;
}
