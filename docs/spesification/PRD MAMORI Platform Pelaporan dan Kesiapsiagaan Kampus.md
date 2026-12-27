# PRD MAMORI: Platform Pelaporan dan Kesiapsiagaan Kampus

**Versi 2.0 (Diselaraskan dengan Implementasi Milestone 1–5) | 14 Desember 2026**
*Studi Kasus Implementasi: Universitas Muhammadiyah Malang (UMM) Kampus III, II, & I*

## 1. Ringkasan Produk

**MAMORI** (*Mahasiswa Monitor Risiko*; dari kata Jepang 守り, "menjaga/melindungi") adalah aplikasi mobile berbasis lokasi (*Location-Based Services*) untuk **melaporkan, memantau, dan memverifikasi kondisi fasilitas serta risiko lingkungan kampus sampai selesai**, sekaligus mendukung **kesiapsiagaan titik keselamatan kampus**.

**Tagline:** *Lihat masalah. Laporkan. Pantau sampai selesai.*

**Posisi:** MAMORI menghubungkan pelapor di lingkungan kampus (mahasiswa, dosen, tenaga kependidikan) dengan pengelola (Sarpras, K3, admin) dalam alur transparan berbasis bukti foto, koordinat GPS, konfirmasi komunitas (*still_there*), dan pemungutan suara penyelesaian (*resolved* + foto bukti selesai).

**Bukan:** media sosial umum, game berbasis lokasi, atau pengganti peringatan dini resmi BMKG/BPBD. MAMORI hanya menyediakan **informasi dan peringatan berbasis komunitas yang belum diverifikasi resmi**.

**Kategori:** Civic Infrastructure & Campus Disaster Mitigation. **SDG:** 11 (Sustainable Cities and Communities).

## 2. Latar Belakang dan Masalah

**Masalah nyata di kampus:**

1. Kerusakan fasilitas (lampu mati, atap bocor, drainase tersumbat, pohon lapuk) dilaporkan lewat chat grup atau lisan, tersebar, tidak terlacak, dan sering terlupakan.
2. Pelapor tidak pernah tahu apakah laporannya ditindaklanjuti, sehingga berhenti melapor.
3. Pihak pengelola (Sarpras, K3) tidak memiliki data terstruktur berbasis lokasi dan menerima laporan duplikat untuk masalah yang sama.
4. Titik keselamatan kampus (gedung utama, titik kumpul, aset keselamatan) perlu dipetakan dalam satu peta interaktif agar mudah diakses saat darurat maupun pelaporan harian.
5. Di area kampus dengan sinyal lemah/terputus, pengguna tetap harus bisa mencatat draf laporan secara offline lalu menyinkronkannya saat koneksi kembali.

**Pelajaran dari platform sejenis (LAPOR!, Qlue, FixMyStreet, SeeClickFix):** warga berhenti melapor ketika laporan tidak ditanggapi. Loop yang sehat adalah *lapor → konfirmasi komunitas → tindak lanjut & bukti selesai → pantau progres*.

## 3. Tujuan dan Non-Tujuan

### Tujuan

| # | Tujuan | Ukuran |
| --- | --- | --- |
| T1 | Membuat pelaporan kondisi kampus cepat dan mudah | Alur 2 tahap cepat (Live Camera → Komposer) selesai < 60 detik |
| T2 | Membuat laporan berujung perbaikan transparan | ≥25% masalah selesai dalam 30 hari dengan bukti foto `resolution` |
| T3 | Memberi data rapi dan minim duplikat bagi pengelola | Radius deteksi duplikat 10 m (`Haversine`) + penggabungan multi-foto |
| T4 | Memetakan batas kampus dan aset keselamatan | Poligon & landmark UMM Kampus III, II, dan I selaras OpenStreetMap |
| T5 | Menjaga keandalan offline & performa 60 FPS | Draf offline di Scoped Storage & render UI patuh *16-Millisecond Mandate* |

### Non-Tujuan (di luar lingkup v1)

- Bukan peringatan dini resmi dan bukan pengganti BMKG/BPBD.
- Bukan media sosial umum: tidak ada pesan pribadi, komentar bebas tanpa konteks laporan, atau konten hiburan.
- Tidak menjamin laporan pasti ditindaklanjuti secara fisik; aplikasi menyediakan jalur transparansi, eskalasi, dan verifikasi komunitas.
- Tidak menggunakan galeri lama untuk laporan baru demi menjaga keaslian bukti lapangan.
- Tidak ada iklan dan tidak ada gamifikasi XP/leaderboard yang mendorong pengguna mendekati bahaya pada v1.

## 4. Pengguna dan Persona

| Peran | Kebutuhan utama | Perilaku di aplikasi |
| --- | --- | --- |
| **Tamu (Guest / Belum Login)** | Menjelajah feed, melihat peta kampus, dan menyimpan draf saat darurat/offline | Membaca feed & peta, menyimpan draf offline; diminta login (*Deferred Auth*) saat publikasi atau voting |
| **Mahasiswa / Pelapor Terautentikasi** | Melapor cepat dengan kamera langsung, memantau progres hingga selesai | Membuat laporan multi-foto, konfirmasi "Masih ada" (`still_there`), dan vote/bukti penyelesaian (`resolved`) |
| **Dosen dan Tenaga Kependidikan** | Melapor masalah fasilitas di ruang kerja dan area fakultas | Sama seperti mahasiswa dengan akses akun kampus |
| **Staf Sarpras / Pengelola & Admin** | Melihat antrean laporan, memverifikasi, mengubah status, dan mengelola pengaturan | Memperbarui status (`terverifikasi`, `diteruskan`, `dikerjakan`, `selesai`, `ditolak`), mengunggah foto penyelesaian, dan mengakses Panel Admin (`app/settings.tsx`) |

**Persona utama:** *Rani, mahasiswa semester 5 UMM Kampus III.* Melihat lampu tangga darurat GKB mati atau drainase meluap. Ingin memotret langsung di tempat, tidak membuat laporan ganda jika sudah ada yang melapor, dan melihat progres hingga selesai di tab Aktivitas.

## 5. Prinsip Produk

1. **Hasil di atas poin.** Penyelesaian masalah nyata lebih utama daripada poin/XP; tidak ada gamifikasi yang memicu laporan palsu atau mendekati bahaya.
2. **Aksi di atas scroll.** Alur lapor 2 tahap (Kamera → Komposer) dan satu tap konfirmasi/penyelesaian.
3. **Clean Monochrome Editorial.** Antarmuka bersih (Instagram x Quora, tipografi `Manrope`, Light & Dark mode) tanpa polusi warna berlebih.
4. **Offline-first & Scoped Storage.** Draf laporan dan antrean foto tersimpan aman di sandbox aplikasi untuk kondisi sinyal lemah/terputus.
5. **Deferred Authentication.** Pengguna dapat menjelajah dan menyimpan draf offline sebelum masuk; login (`expo-secure-store` + Campus Auth Gate) diminta saat aksi tulis publik.
6. **Jujur tentang batas.** Selalu tampilkan status verifikasi dan sumber data.
7. **Performa & Nol Kebocoran Memori.** Kepatuhan *16-Millisecond Mandate* (60 FPS) dan pembersihan subscription GPS/RxJS/animasi secara ketat.

## 6. Lingkup MVP (v1) dan Pengembangan Lanjutan

| Prioritas | Fitur |
| --- | --- |
| **P0 — Terimplementasi (v1, Milestone 1–5)** | Live Camera (`expo-camera`) dengan zoom/flash & overlay GPS real-time + multi-foto hingga 5 foto; Komposer 1 halaman (6 kategori, 3 keparahan, simpan draf offline / bagikan); Offline-first Scoped Storage (`expo-file-system`) & state machine TUS upload (batas foto 10 MB, chunk 6 MB); `expo-secure-store` + Deferred Auth (`AuthSheet`) + Campus Auth Gate & OAuth callback; Peta LBS interaktif (`react-native-maps` native + Leaflet Web) dengan poligon & landmark UMM Kampus III, II, I (selaras OSM) serta Ray-Casting geofence batas kampus; Deteksi duplikat Haversine radius **10 m** dengan opsi gabung foto bukti; Feed full-bleed dengan filter/pencarian reaktif **RxJS** (`debounceTime`, `distinctUntilChanged`, `switchMap`); Konfirmasi "Masih ada" (`still_there`), crowd resolution vote (`resolved`), & unggah foto bukti `resolution`; Timeline status & progress bar di tab Aktivitas (`my-reports.tsx`); Profil gaya Instagram (bio, statistik, grid foto di `profile.tsx`, `profile/edit.tsx`, `user/[id].tsx`) & Pengaturan/Admin (`app/settings.tsx`); Sinkronisasi Supabase 3NF (8 tabel + `incidents_feed_view` + Realtime WebSocket) & Zustand UDF Store |
| **P1 — Rilis Akhir Akademik (Milestone 6–7)** | Uji integrasi komponen UI & alur E2E pelaporan-sinkronisasi; Konfigurasi `eas.json` & `npx expo-doctor`; Build **Standalone Android APK** via Expo EAS Build & uji perangkat fisik; Finalisasi laporan akhir (Bab I–V), `README.md`, dan demo langsung |
| **Pengembangan Lanjutan (Pasca-v1 / Roadmap)** | Blur wajah & plat nomor otomatis di foto; Penanaman watermark koordinat-waktu ke bitmap piksel foto; Push notification (FCM/Expo Push) perubahan status & notifikasi masuk zona rawan bencana; Check-in "Saya Aman" & tombol darurat "Butuh Bantuan" penuh; Mode Darurat & data jalur evakuasi/APAR/P3K detail; Dasbor web pengelola (ekspor CSV/PDF); Integrasi BMKG/InaRISK; Gamifikasi berbasis hasil (XP/reputasi/leaderboard) |

### 6.1 Pemetaan Milestone Aktual (Pertemuan 9–15)

| Pertemuan | Milestone | Status & Implementasi Aktual |
| --- | --- | --- |
| 9 (M1) | Inisialisasi LBS, Haversine, & Peta Awal | **Selesai** — Init Expo + Supabase, `useLocationTracking`, Haversine, CI GitHub Actions, UI peta Pertemuan 9 |
| 10 (M2) | Secure Store, Scoped Storage, JIT, & Geofencing UMM | **Selesai** — `expo-secure-store` + `AuthSheet`, draf offline `expo-file-system` + TUS, JIT permission + `CameraView`, poligon UMM III/II/I, radius duplikat 10 m, UI Clean Monochrome |
| 11 (M3) | Zustand UDF, RxJS Pipeline, & Supabase Realtime | **Selesai** — Store Zustand UDF, RxJS `debounceTime`/`switchMap`, `incidents_feed_view` + Realtime WebSocket, align poligon OSM, Light/Dark theme |
| 12 (M4) | Responsive Layout, Reanimated v4, & Auth Gate | **Selesai** — `useResponsiveLayout`, `SkeletonLoader` opacity-pulse, `Manrope`, floating navbar, Campus Auth Gate & OAuth callback |
| 13 (M5) | Audit Arsitektur, 16ms Mandate, 3NF, Multi-Foto, & Profil | **Selesai** — Refaktor modular hooks/komponen, ESLint 0 error/warning, Zero Memory Leak (`createLocationTrackingSession`, `AbortController`), 60 FPS (`React.memo` O(1), jitter quantization), skema 3NF 8 tabel, multi-foto, crowd resolution vote, profil grid & `settings.tsx` |
| 14 (M6) | Pengujian UI/E2E & Standalone Android APK | **Berikutnya** — Tes integrasi/E2E, `eas.json` + `npx expo-doctor`, EAS Build APK & uji perangkat fisik |
| 15 (M7) | Integrasi Akhir, Dokumentasi, & Live Demo | **Berikutnya** — Merge ke `dev`/`main`, finalisasi `README.md`, laporan akhir Bab I–V, presentasi demo |

## 7. Kebutuhan Fungsional

### 7.1 Pelaporan & Kamera Langsung (P0)

| ID | Kebutuhan | Status v1 |
| --- | --- | --- |
| F-01 | Pengambilan foto bukti langsung dari kamera (`expo-camera` `CameraView`) tanpa akses galeri untuk menjaga keaslian bukti lapangan. | Terimplementasi |
| F-02 | Sistem mengambil koordinat GPS dan stempel waktu otomatis saat pelapor membuka kamera/komposer, termasuk opsi simulasi koordinat UMM untuk pengujian. | Terimplementasi |
| F-03 | Pengguna memilih kategori komposer: `bencana` (Risiko Bencana), `listrik` (Listrik/Penerangan), `drainase` (Drainase/Banjir), `pohon` (Pohon/Lingkungan), `fasilitas` (Fasilitas), `kebersihan` (Kebersihan). | Terimplementasi |
| F-04 | Pengguna mengisi judul ringkas dan deskripsi masalah pada komposer satu halaman. | Terimplementasi |
| F-05 | Pengguna menandai tingkat keparahan (`rendah`, `sedang`, `tinggi`) dan mengunggah hingga 5 foto bukti dalam satu laporan. | Terimplementasi |
| F-06 | Alur lapor disederhanakan menjadi 2 tahap cepat (Live Camera → Komposer). Draf dan foto disimpan offline di `documentDirectory` (`expo-file-system`). | Terimplementasi |
| F-07 | Blur otomatis wajah dan plat nomor pada foto sebelum tampil publik. | Pengembangan Lanjutan |
| F-08 | Sistem memvalidasi posisi pelapor berada di dalam poligon area UMM (Kampus III, II, atau I) dengan algoritma Ray-Casting (`isPointInsidePolygon`). | Terimplementasi |
| F-09 | UI menampilkan overlay tag GPS & waktu real-time; koordinat dan waktu tercatat pada metadata laporan serta foto bukti. Penanaman watermark permanen ke bitmap piksel foto masuk pengembangan lanjutan. | Sebagian (Metadata & Overlay UI) |

### 7.2 Peta LBS, Geofencing Kampus, & Deteksi Duplikat (P0)

| ID | Kebutuhan | Status v1 |
| --- | --- | --- |
| F-10 | Peta interaktif (`react-native-maps` native, Leaflet Web) menampilkan marker insiden berdasarkan lokasi, kategori, status, dan keparahan, serta landmark/titik kumpul UMM. | Terimplementasi |
| F-11 | Saat laporan baru dibuat, sistem mencari Incident aktif dalam **radius 10 meter** dengan kategori yang sama menggunakan **Haversine di sisi klien** (`geo.actions.ts`). | Terimplementasi |
| F-12 | Jika ada kandidat duplikat, modal konfirmasi menawarkan pengguna untuk menggabungkan foto bukti tambahan ke Incident yang sudah ada atau membuat Incident baru. | Terimplementasi |
| F-13 | Foto bukti tambahan yang digabung masuk ke `incident_photos` pada Incident yang sama tanpa menggandakan entri Incident. | Terimplementasi |
| F-14 | Deteksi kandidat duplikat dan filter feed/peta (pencarian teks, kategori, status, keparahan, urutkan) menggunakan **RxJS Pipeline** (`debounceTime`, `distinctUntilChanged`, `switchMap`). | Terimplementasi |
| F-15 | Pemisahan/penggabungan Incident manual serta moderasi status oleh Admin/Pengelola melalui halaman `app/settings.tsx` dan detail insiden. | Terimplementasi (Dasar) |
| F-16 | Notifikasi push otomatis saat pengguna memasuki poligon zona rawan bencana. | Pengembangan Lanjutan |

### 7.3 Konfirmasi, Crowd Resolution, & Status (P0)

| ID | Kebutuhan | Status v1 |
| --- | --- | --- |
| F-20 | Pengguna terautentikasi dapat memberi konfirmasi satu tap "Masih ada" (`still_there`) pada Incident sebagai sinyal prioritas. | Terimplementasi |
| F-21 | Pengguna maupun staf/admin dapat mengirimkan suara penyelesaian (`resolved`) dan mengunggah foto bukti selesai (`photo_type = 'resolution'`), dengan ambang verifikasi/selesai terpusat di `incidents_feed_view` dan `app_settings`. | Terimplementasi |
| F-30 | Alur status publik: `dilaporkan` → `terverifikasi` → `diteruskan` → `dikerjakan` → `selesai` (serta `ditolak`). | Terimplementasi |
| F-31 | Setiap perubahan status dicatat di `status_events` beserta waktu dan pelaku perubahan, dan tampil real-time di feed serta progress bar tab Aktivitas (`my-reports.tsx`). | Terimplementasi |
| F-32 | Notifikasi push perangkat untuk setiap perubahan status. | Pengembangan Lanjutan |

### 7.4 Profil, Pengaturan, Keamanan Klien, & Offline (P0)

| ID | Kebutuhan | Status v1 |
| --- | --- | --- |
| F-90 | **Scoped Storage:** foto bukti dan draf offline disimpan di `documentDirectory` (`expo-file-system`), bukan di galeri publik, dengan batas ukuran foto 10 MB dan chunk upload 6 MB (TUS state machine). | Terimplementasi |
| F-91 | Token sesi autentikasi disimpan terenkripsi di `expo-secure-store` dengan sanitasi kunci, bukan di AsyncStorage biasa. | Terimplementasi |
| F-92 | Izin kamera dan lokasi diminta **Just-In-Time (JIT)** dengan penjelasan (*rationale*) yang jelas. | Terimplementasi |
| F-93 | Profil pengguna bergaya grid Instagram (`profile.tsx`, `profile/edit.tsx`, `user/[id].tsx`) dan halaman Pengaturan (`app/settings.tsx`) untuk Tema (Light/Dark), Simulasi Offline, Izin Perangkat, dan Panel Admin. | Terimplementasi |

### 7.5 Fitur Pengembangan Lanjutan (P1 / Pasca-v1)

- **Kesiapsiagaan & Mode Darurat Penuh (F-50, F-60–F-66):** check-in "Saya Aman" antrean offline, tombol "Butuh Bantuan" ke kontak resmi (112, BPBD, Basarnas, Satpam UMM), pengumuman resmi satu arah, peta jalur evakuasi/APAR/P3K/AED offline, dan penilaian kerusakan pasca-kejadian.
- **Dasbor Web Mitra Pengelola (F-40–F-45):** dasbor web khusus Sarpras/K3, ekspor CSV, dan laporan mingguan otomatis PDF.
- **Gamifikasi Berbasis Hasil (F-70–F-77):** XP setelah laporan terverifikasi dan terselesaikan, reputasi pelapor, kuota harian, dan leaderboard per area tanpa bonus area berbahaya.
- **Privasi Lanjutan (F-07):** blur wajah & plat nomor otomatis di sisi klien/server.

## 8. Arsitektur & Model Data Inti (Implementasi Aktual)

### 8.1 Arsitektur Aplikasi Mobile

- **Framework & Navigasi:** Expo SDK 58 (`React Native 0.88`, `React 19`), **Expo Router** dengan 5 tab utama (`index.tsx` Feed, `map.tsx` Peta LBS, `report.tsx` Kamera/Komposer, `my-reports.tsx` Aktivitas/Draf, `profile.tsx` Profil) + rute stack `app/settings.tsx`, `app/profile/edit.tsx`, `app/user/[id].tsx`, dan grup `(auth)`.
- **State Management:** **Zustand (UDF Store)** dengan precision selectors; orkestrasi controller dipisahkan ke custom hooks (`useIncidentFeedController`, `useCampusDetection`, `useDuplicateDetection`, `useReportSubmission`, `useLocationTracking`, `useConnectivityAndSync`, `useAuth`).
- **Stream & Performa:** **RxJS** (`debounceTime`, `distinctUntilChanged`, `switchMap`) untuk pencarian/filter dan duplikat; `React.memo` dengan komparator O(1), `quantizeCampusDistanceMeters`, `FEED_FLATLIST_PERF_CONFIG`, serta `react-native-reanimated` v4.

### 8.2 Skema Basis Data 3NF Supabase (8 Tabel + 1 View)

Backend tunggal menggunakan **Supabase** (PostgreSQL, Auth, Storage, Realtime WebSocket) dengan skema 3NF pada migrasi `20261208143000_simplify_3nf_schema.sql`:

| Entitas (Tabel / View) | Fungsi Utama |
| --- | --- |
| `profiles` | Data profil pengguna (nama, avatar, bio, program studi/unit) |
| `roles` | Daftar peran sistem (`student`, `staff`, `admin`, dll.) |
| `user_roles` | Pemetaan peran pengguna (many-to-many) |
| `app_settings` | Konfigurasi terpusat aplikasi (termasuk ambang batas verifikasi & crowd resolution) |
| `incidents` | Data inti laporan insiden (kategori, keparahan, status, koordinat, `campus_id`, pelapor) |
| `incident_photos` | Foto bukti multi-upload (`photo_type`: `evidence` atau `resolution`) per insiden |
| `incident_confirmations` | Catatan suara/dukungan pengguna (`still_there` dan `resolved`) per insiden |
| `status_events` | Log kronologis perubahan status insiden beserta pelaku dan catatan |
| `incidents_feed_view` (View) | Agregasi siap-tampil untuk feed, peta, jumlah suara, foto bukti, dan progres status |

## 9. Alur Pengguna Utama

**A. Melapor masalah harian (Online atau Offline)**
1. Buka aplikasi → tab Kamera/Lapor (`report.tsx`) → beri izin kamera & lokasi JIT bila belum aktif.
2. Ambil hingga 5 foto langsung dari `CameraView`; sistem mendeteksi koordinat GPS dan mengecek batas poligon UMM III/II/I.
3. Lanjut ke komposer satu halaman: isi judul, deskripsi, kategori, dan tingkat keparahan.
4. Jika online dan ada insiden serupa dalam radius 10 m, modal menawarkan gabung foto bukti ke insiden yang ada atau buat insiden baru.
5. Pengguna dapat memilih **Simpan Draf** (offline di Scoped Storage) atau **Bagikan Laporan** (meminta login via `AuthSheet` jika masih tamu).

**B. Konfirmasi, Crowd Resolution, & Tindak Lanjut**
1. Di Feed atau Peta LBS, pengguna melihat laporan sekitar dan menekan **"Masih ada"** (`still_there`) untuk memperkuat prioritas.
2. Ketika masalah sudah ditangani, pengguna atau staf/admin dapat mengirim suara **Selesai** (`resolved`) beserta foto bukti `resolution`.
3. Staf/Admin juga dapat mengubah status melalui alur detail insiden atau Panel Admin di `app/settings.tsx`.
4. Pelapor memantau status dan progress bar secara real-time di tab **Aktivitas** (`my-reports.tsx`).

## 10. Kebutuhan Non-Fungsional

| Aspek | Target |
| --- | --- |
| **Kinerja** | 60 FPS (*16-Millisecond Mandate* ≤ 16,67 ms per frame JS); windowing `FlatList` terukur; *zero memory leak* pada watcher GPS, RxJS, dan animasi |
| **Offline** | Draf laporan dan antrean foto tetap dapat disimpan dan dikelola di Scoped Storage tanpa sinyal |
| **Keamanan** | Token sesi di `expo-secure-store`, RLS Supabase per peran, validasi poligon area kampus, foto hanya kamera langsung |
| **Platform** | Mobile Android (utama, target Standalone APK via EAS Build) & iOS, serta dukungan pratinjau Web (Leaflet map) |
| **Bahasa & Tema** | Bahasa Indonesia default; Clean Monochrome Editorial (`Manrope`) mendukung Light & Dark mode |

## 11. Privasi, Keamanan, dan Etika (Catatan Amanah AIK)

- **Izin Just-In-Time (JIT):** izin kamera dan lokasi diminta hanya saat fitur dibutuhkan dengan penjelasan transparan.
- **Scoped Storage & Keamanan Kredensial:** foto dan draf disimpan privat di direktori sandbox aplikasi; token disimpan di hardware-backed `expo-secure-store`.
- **Kejujuran Sumber & Batas:** laporan komunitas tidak diklaim sebagai peringatan resmi BMKG/BPBD; tidak ada insentif yang mendorong pengguna mendekati lokasi berbahaya.
- **Refleksi AIK (*Ikhlas, Itqan, Amanah*):** menjaga kualitas kode melalui Architect's Audit Protocol, melindungi kredensial serta privasi data lokasi pengguna sebagai amanah, dan menyajikan informasi status secara jujur.

## 12. Rencana Pengujian & Penutup Akademik (Milestone 6–7)

1. **Verifikasi Teknis Terautomasi:** mempertahankan `npm run lint` (`0` error/warning), `npx tsc --noEmit` (`0` error), `npm run typecheck:test`, dan memperluas unit test (`97` tes saat ini) dengan uji integrasi UI & E2E.
2. **Build & Uji Perangkat Fisik (Milestone 6):** menyusun `eas.json`, menjalankan `npx expo-doctor`, membangun Standalone Android APK via `npx eas-cli@latest build`, dan memverifikasi di perangkat fisik.
3. **Finalisasi (Milestone 7):** merge `refactor/milestone-5` ke `dev`/`main`, pembaruan `README.md`, penyusunan laporan akhir Bab I–V, dan live demo.
