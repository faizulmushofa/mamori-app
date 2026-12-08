# Autentikasi MAMORI

Dokumen ini merangkum cara kerja autentikasi di aplikasi Mamori, khususnya
Supabase Auth, agar tidak tertukar antara **OAuth Server (provider)** dan
**Google Sign-In (client)**.

---

## 1. Ringkasan Metode Masuk

| Metode | Status | Kode |
|---|---|---|
| Email + Kata Sandi | **Aktif** (selalu) | `signInWithPassword`, `signUpWithPassword` |
| Google (OAuth) | **Aktif via flag** — butuh development build | `signInWithGoogle` |
| OAuth Server pihak ketiga | **Tidak dipakai** | — |

Gerbang Google dikendalikan satu flag:

```ini
EXPO_PUBLIC_GOOGLE_SIGN_IN_ENABLED=false   # default
EXPO_PUBLIC_ENFORCE_CAMPUS_EMAIL=true      # default
```

Logika flag, daftar domain kampus, dan penerjemah pesan galat ada di
`lib/auth/auth.config.ts` (modul murni, diuji di `tests/auth.test.ts`).
Semua pemanggilan Supabase Auth dipusatkan di `lib/actions/auth.actions.ts`.

---

## 2. Aturan Kata Sandi

Dua lapis validasi:

**Lapis 1 — client** (`app/(auth)/register.tsx`, langkah 2 wizard):

| Aturan | Nilai |
|---|---|
| Wajib diisi | Ya |
| Panjang minimal | **6 karakter** |
| Harus sama dengan Konfirmasi Kata Sandi | Ya |
| Wajib huruf besar/kecil/angka/simbol | Tidak ada aturan komposisi |

**Lapis 2 — server** (Supabase Dashboard → Authentication → Providers → Email
→ *Minimum password length*, default 6). Ini yang **menentukan sebenarnya**.
Kalau server diset lebih ketat, pendaftaran tetap ditolak walau lolos client.

> ⚠️ Pesan `'Kata sandi terlalu pendek. Minimal 6 karakter.'` di
> `translateAuthError()` masih **hardcoded**. Jika minimum di dashboard diubah,
> ubah juga angka tersebut agar pesan tidak menyesatkan.

Login tidak memvalidasi panjang kata sandi — aturan panjang hanya relevan saat
membuat akun.

---

## 3. Alur Pendaftaran (Wizard 2 Langkah)

`app/(auth)/register.tsx` dipecah dua langkah agar field yang diketik tidak
tertutup keyboard pada layar compact:

- **Langkah 1** — Peran Kampus, Nama Lengkap\*, NIM/NIP\*, Fakultas
- **Langkah 2** — Email Kampus\*, Kata Sandi\*, Konfirmasi Kata Sandi\*

Tombol `Lanjut` memvalidasi langkah 1 saja; `Daftar Akun Baru` di langkah 2
memvalidasi kredensial lalu memanggil `signUpWithPassword`.

Catatan keamanan: `is_campus_verified` **tidak** dikirim dari client karena
user metadata dapat diubah sendiri. Verifikasi kampus harus ditentukan server
(DB trigger / RPC) — **belum diimplementasikan**.

---

## 4. ⚠️ Jangan Tertukar: OAuth Server vs Google Provider

Supabase Dashboard menampilkan blok **"OAuth Endpoints"**. Itu adalah
**Supabase sebagai Identity Provider** (aplikasi lain login memakai akun
Mamori), **bukan** tombol "Masuk dengan Google" di aplikasi ini.

| | Supabase sebagai OAuth **Provider** | Supabase sebagai OAuth **Client** |
|---|---|---|
| Endpoint | `/auth/v1/oauth/authorize`, `/oauth/token`, `/.well-known/jwks.json`, `/.well-known/openid-configuration` | Tidak ada endpoint publik |
| Arah | Aplikasi pihak ketiga → login ke akun Mamori | Mamori → login lewat Google |
| Dipakai Mamori? | **Tidak** | Ya (saat flag aktif) |

Endpoint OAuth Server **tidak boleh** dimasukkan ke aplikasi Expo. Memasukkan
endpoint tersebut tidak membuat Google Sign-In berfungsi; yang terjadi justru
membuka Mamori sebagai SSO bagi aplikasi lain.

### Endpoint OAuth Server proyek ini (referensi saja)

```
Authorization : https://sufgdgoiuibnnenvuhon.supabase.co/auth/v1/oauth/authorize
Token         : https://sufgdgoiuibnnenvuhon.supabase.co/auth/v1/oauth/token
JWKS          : https://sufgdgoiuibnnenvuhon.supabase.co/auth/v1/.well-known/jwks.json
OIDC discovery: https://sufgdgoiuibnnenvuhon.supabase.co/auth/v1/.well-known/openid-configuration
```

---

## 5. Cara Mengaktifkan Google Sign-In

Empat langkah, semuanya di luar kode:

### Langkah 1 — Google Cloud Console

Buat OAuth Client ID bertipe **Web application**, lalu isi
**Authorized redirect URI** dengan callback Supabase:

```
https://sufgdgoiuibnnenvuhon.supabase.co/auth/v1/callback
```

> Perhatikan: host `supabase.co` dan path `/auth/v1/callback`.
> **Bukan** `/auth/v1/oauth/token`, **bukan** `/auth/v1/oauth/authorize`.

Simpan **Client ID** dan **Client Secret**.

### Langkah 2 — Supabase Dashboard

Authentication → Providers → **Google** → aktifkan, tempel Client ID dan
Client Secret dari langkah 1.

### Langkah 3 — Redirect URL aplikasi

Authentication → URL Configuration → **Redirect URLs**, tambahkan:

```
mamori://auth/callback
http://localhost:8081        # untuk pengembangan web
```

Nilai `mamori://auth/callback` bersumber dari `AUTH_CALLBACK_URL` di
`lib/auth/auth.config.ts` dan ditangani oleh `app/(auth)/callback.tsx`.

### Langkah 4 — Aktifkan flag

```ini
EXPO_PUBLIC_GOOGLE_SIGN_IN_ENABLED=true
```

Restart development server setelah mengubah `.env` (variabel `EXPO_PUBLIC_*`
di-*inline* saat bundling).

### Pemeriksaan akhir

- Tombol Google muncul di `app/(auth)/login.tsx`.
- `supabase.ts` memakai `flowType: 'pkce'` dan `detectSessionInUrl: false`.
- Email Google di luar `CAMPUS_EMAIL_DOMAINS` ditolak bila
  `EXPO_PUBLIC_ENFORCE_CAMPUS_EMAIL=true`.

### ⚠️ Google Sign-In tidak berfungsi di Expo Go

`getAuthRedirectUri()` memakai `makeRedirectUri({ scheme: 'mamori' })` yang
menghasilkan **`mamori://auth/callback`** pada development/standalone build.
Di Expo Go skema yang dipakai adalah `exp://…`, dan `exp://` **tidak dapat
didaftarkan** sebagai Redirect URL di Supabase Dashboard — sehingga alur OAuth
pasti gagal.

Karena itu aplikasi mendeteksi lingkungan lebih dulu
(`lib/auth/auth.environment.ts`):

- `Constants.appOwnership === 'expo' | 'guest'` → **Expo Go**. Tombol Google
  diganti catatan "memerlukan development build", dan `signInWithGoogle()`
  menolak lebih awal tanpa membuka browser.
- `null` / `'standalone'` → development build, alur normal berjalan.

Jalankan `npx expo run:android` untuk menguji Google Sign-In.

---

## 6. Domain Kampus yang Diizinkan

```
umm.ac.id
webmail.umm.ac.id
mhs.umm.ac.id
student.umm.ac.id
staff.umm.ac.id
```

Daftar ini ada di `CAMPUS_EMAIL_DOMAINS` (`lib/auth/auth.config.ts`). Tambah
domain baru di sana, bukan di dalam komponen.

---

## 7. Kalau Kelak Butuh OAuth Server (Pihak Ketiga)

Belum diimplementasikan. Yang perlu disiapkan:

1. Registrasi **OAuth client** (client_id, client_secret, redirect URI) di
   Dashboard Supabase — bukan di kode aplikasi.
2. Halaman **consent screen** (Supabase menyediakan versi default).
3. Penentuan **scopes** yang diizinkan (`openid`, `email`, `profile`).
4. Endpoint **validasi token / userinfo** di sisi aplikasi bila pihak ketiga
   membutuhkan data user.

Pertimbangan: setiap endpoint OAuth yang aktif memperbesar permukaan serangan.
Aktifkan hanya bila ada kebutuhan integrasi nyata dan client sudah terdaftar.

---

## 8. Keyboard pada Form Auth

Penyebab field tertutup keyboard di Android + Expo Go adalah **keterbatasan
ruang**, bukan logika scroll. Solusi yang dipakai:

- `hooks/useKeyboardAwareScroll.ts` — mengukur posisi field, menggulir pada
  `onFocus`, lalu **menyesuaikan ulang** memakai tinggi keyboard sebenarnya
  saat `keyboardDidShow` / `keyboardWillShow`.
- `components/auth/StickySubmitBar.tsx` — tombol aksi menempel di atas keyboard.
- `compactAuthStyles` di `styles/auth.style.ts` — spacing & tinggi field lebih
  ringkas saat `isCompactHeight` (tinggi layar < 560).
- Wizard 2 langkah pada pendaftaran agar tiap langkah muat di atas keyboard.
- `app.json`: `android.softwareKeyboardLayoutMode: "resize"` — **hanya berlaku
  setelah development build** (`npx expo run:android`); diabaikan Expo Go.

---

## 9. Berkas Terkait

| Berkas | Peran |
|---|---|
| `lib/supabase.ts` | Klien Supabase (PKCE) |
| `lib/auth/auth.config.ts` | Flag, domain kampus, `translateAuthError` |
| `lib/auth/auth.environment.ts` | Deteksi Expo Go vs development build |
| `lib/actions/auth.actions.ts` | `signInWithPassword`, `signUpWithPassword`, `signInWithGoogle` |
| `app/(auth)/login.tsx` | Masuk email/kata sandi + tombol Google |
| `app/(auth)/register.tsx` | Wizard pendaftaran 2 langkah |
| `app/(auth)/callback.tsx` | Penukaran kode OAuth (PKCE) |
| `hooks/useKeyboardAwareScroll.ts` | Penanganan keyboard |
| `tests/auth.test.ts` | Tes konfigurasi & terjemahan galat |
