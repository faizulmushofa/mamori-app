# Architect’s Audit Protocol & 16ms Performance Report — MAMORI

Dokumen ini merangkum hasil pelaksanaan **Architect’s Audit Protocol**, **AI Vibe Coding Refactoring**, **16-Millisecond Mandate (60 FPS)**, serta refleksi nilai **Al-Islam dan Kemuhammadiyahan (AIK)** (*Ikhlas, Itqan, Amanah*) pada Pertemuan 13 (Milestone 5 — Sub-CPMK 11) di branch `refactor/milestone-5`.

---

## 1. Ringkasan Refaktorisasi Arsitektur (*Separation of Concerns*)

Refaktorisasi terarah dilakukan pada Antigravity IDE untuk memisahkan *business logic* reaktif dari komponen layar UI serta menjaga kepatuhan terhadap aturan React Compiler & ESLint (`0 error, 0 warning`):

| Area Refaktorisasi | Sebelum (Milestone 4) | Sesudah (Milestone 5) | Manfaat Arsitektural |
|---|---|---|---|
| **Orkestrasi RxJS Feed** | Tertanam langsung di dalam `app/(tabs)/index.tsx` (~903 baris) dengan state ganda `feedMode` + `sortOption` | Diekstrak ke custom hook `hooks/useIncidentFeedController.ts` dengan derived state bebas *cascading render* | Layar fokus pada deklarasi UI; lifecycle stream RxJS terisolasi bersih |
| **Kamera & Komposer Laporan** | Monolitik di `app/(tabs)/report.tsx` (~1.103 baris) | Dipangkas menjadi 332 baris via `useCampusDetection`, `useDuplicateDetection`, `useReportSubmission`, `report.constants.ts`, & 8 subkomponen `components/report/*` | Pemisahan tegas antara layar orkestrator, sensor/geofence, & presentasi form |
| **Modal Filter & Detail Feed** | Inline `<Modal>` besar di dalam `app/(tabs)/index.tsx` | Diekstrak menjadi `components/feed/FeedFilterSheet.tsx` & `components/feed/IncidentDetailSheet.tsx` (`React.memo`) | Interaksi sheet tidak memicu evaluasi ulang pohon daftar utama |
| **Kartu Aktivitas & Draf Offline** | Inline closure `renderItem` di `app/(tabs)/my-reports.tsx` | Diekstrak ke `components/reports/SubmittedReportCard.tsx` & `components/reports/OfflineDraftCard.tsx` (`React.memo`) | Baris daftar terisolasi penuh saat progres sinkronisasi berubah |
| **Sesi Pelacakan GPS Asinkron** | Logika async `watchCoords` bercampur di dalam `useLocationTracking.ts` | Diekstrak ke session manager murni `lib/actions/locationSession.actions.ts` (`createLocationTrackingSession`) | Menutup celah *in-flight watcher leak* dan dapat diuji 100% secara deterministik di Node.js |
| **Utilitas Frame Budget 16ms** | Perhitungan jarak mentah float & `React.memo` shallow bawaan | Diekstrak ke `lib/actions/performance.actions.ts` (`quantizeCampusDistanceMeters`, `areIncidentFeedCardPropsEqual`) | Meredam jitter sub-meter GPS dan mencegah re-render lintas kartu |
| **Normalisasi Skema & Profil** | 17 tabel dengan 13 tabel menganggur + `blocks_evacuation` + profil bercampur pengaturan | Diringkas menjadi **8 tabel 3NF** (`20261208143000_simplify_3nf_schema.sql`), multi-foto & bukti selesai publik, serta pemisahan `profile.tsx` (grid foto), `app/settings.tsx` (termasuk Panel Admin), `app/profile/edit.tsx`, & `app/user/[id].tsx` | Skema 100% selaras ERD & UI; logika ambang suara dikelola terpusat di `app_settings` |

---

## 2. Architect’s Audit Protocol Checklist

### Check 1: Explicit Error Handling & JIT Runtime Permissions

| Modul / Boundary | Penanganan Izin & Error Eksplisit | Status |
|---|---|---|
| **Izin Kamera & Lokasi (JIT)** (`lib/actions/permission.actions.ts`, `app/(tabs)/report.tsx`, `hooks/useLocationTracking.ts`) | Meminta izin tepat saat fitur dibutuhkan (*Just-In-Time*) dengan rationale bahasa Indonesia yang edukatif. Penolakan izin tidak menghentikan aplikasi: Peta & Kamera menyediakan tombol simulasi kampus (**"Tes di GKB 3"**) dan tampilan fallback izin. | **LULUS** |
| **Sesi GPS Hardware** (`lib/actions/locationSession.actions.ts`) | Seluruh tahap `requestPermission`, `getCurrentCoords`, dan `watchCoords` dibungkus `try/catch` eksplisit yang mereset `isLoading: false` dan menyetel pesan galat terukur (`"Izin akses lokasi ditolak"` / pesan sensor). | **LULUS** |
| **Autentikasi & Keluar Sesi** (`lib/actions/auth.actions.ts`, `hooks/useAuth.ts`, `app/(auth)/callback.tsx`) | Validasi domain email resmi UMM (`CAMPUS_EMAIL_DOMAINS`), deteksi pembatasan OAuth pada Expo Go, penerjemah error Supabase ke bahasa Indonesia (`translateAuthError`), serta blok `try/catch/finally` pada `signOut()` agar state lokal selalu bersih meski keluar saat offline. | **LULUS** |
| **Scoped Storage & Antrean Draf** (`lib/actions/draft.actions.ts`, `lib/actions/upload.actions.ts`, `app/(tabs)/my-reports.tsx`) | Validasi ukuran berkas maks. `10 MB`, sanitasi kunci `expo-secure-store`, state machine resumable TUS (`401/403` auth-stop vs retry jaringan), serta dialog `Alert` eksplisit bila hapus/sinkronisasi draf menemui kendala. | **LULUS** |
| **Deteksi Jaringan vs Error Skema** (`stores/createMamoriStore.ts`, `lib/actions/incident.actions.ts`) | `isTransportOrNetworkError` memisahkan kegagalan jaringan murni dari kode error skema PostgREST sehingga server aktif tidak salah ditandai sebagai offline. | **LULUS** |

### Check 2: Graceful Fallbacks & Skeleton UI

| Skenario Gangguan / Loading | Mekanisme Fallback Aplikasi | Status |
|---|---|---|
| **Pemuatan Awal Lini Masa & Draf** (`components/common/SkeletonLoader.tsx`) | Menampilkan `FeedSkeletonList` (otomatis menyesuaikan layout portrait maupun kartu horizontal landscape) dan `ReportSkeletonList` beranimasi denyut opacity UI-thread (`0.42 <-> 0.86`) tanpa lompatan tata letak (*layout shift*). | **LULUS** |
| **Koneksi Kampus Terputus / Mode Offline** (`stores/createMamoriStore.ts`, `components/common/SyncAndOfflineBanner.tsx`) | Hidrasi instan dari cache lokal yang telah disanitasi (`sanitizeCachedIncidents`), penyimpanan bukti laporan ke Scoped Storage (`saveDraft`), indikator `SyncAndOfflineBanner`, dan *auto-sync* saat `AppState` kembali aktif atau jaringan pulih. | **LULUS** |
| **Gagal Memuat Foto / Avatar** (`components/feed/IncidentFeedCard.tsx`, `components/reports/SubmittedReportCard.tsx`) | Handler `onError` lokal mengganti `<Image>` yang gagal dimuat dengan placeholder vektor ikon & inisial nama pelapor tanpa merusak kartu. | **LULUS** |
| **Tamu Belum Login (*Deferred Auth*)** (`components/auth/AuthSheet.tsx`) | Pengguna tamu tetap dapat menelusuri lini masa, memantau peta risiko kampus, dan mengamankan draf darurat; `AuthSheet` hanya muncul kontekstual saat publikasi publik atau konfirmasi *"Masih ada"*. | **LULUS** |

### Check 3: Unsubscribe & Cleanup (*Zero Memory Leak Audit*)

| Sumber Listener / Resource | Lokasi Implementasi | Mekanisme Pembersihan Unmount | Status |
|---|---|---|---|
| **Native GPS Position Watcher** | `lib/actions/locationSession.actions.ts` & `hooks/useLocationTracking.ts` | `session.dispose()` memanggil `subscription.remove()` dan menaikkan `currentRunId`. Jika `watchCoords` selesai *setelah* unmount (*in-flight race*), watcher baru langsung dipanggil `.remove()` seketika (diverifikasi unit test). | **LULUS** |
| **RxJS Search & Duplicate Streams** | `hooks/useIncidentFeedController.ts`, `app/(tabs)/report.tsx`, `lib/actions/rxjs.actions.ts` | Memanggil `resultsSub.unsubscribe()`, `searchingSub.unsubscribe()`, dan `pipeline.dispose()` (menutup seluruh `BehaviorSubject` internal). | **LULUS** |
| **Supabase Realtime WebSocket** | `hooks/useConnectivityAndSync.ts`, `lib/actions/incident.actions.ts` | Cleanup `unsubscribeRealtime()` melepas channel PostgreSQL changes dari klien Supabase. | **LULUS** |
| **AppState, Web Online/Offline, & Fetch Probe** | `hooks/useConnectivityAndSync.ts` | Menghapus `appStateSub.remove()`, `window.removeEventListener`, `clearTimeout`, serta membatalkan request jaringan yang masih berjalan via `AbortController.abort()`. | **LULUS** |
| **Supabase Auth Listener** | `hooks/useAuth.ts` | Guard `isMounted = false` dan `subscription.unsubscribe()` pada cleanup `onAuthStateChange`. | **LULUS** |
| **Keyboard Listener & Animation Frame** | `hooks/useKeyboardAwareScroll.ts` | Menghapus `showSub.remove()`, `hideSub.remove()`, dan membatalkan frame tertunda melalui `cancelAnimationFrame(rafIdRef.current)`. | **LULUS** |
| **Reanimated UI-Thread SharedValues** | `components/common/SkeletonLoader.tsx`, `components/feed/IncidentFeedCard.tsx`, `app/(tabs)/report.tsx` | Memanggil `cancelAnimation(...)` saat komponen unmount sehingga worklet animasi tidak tertahan di UI thread. | **LULUS** |
| **Kamera Fisik & LED Torch** | `app/(tabs)/report.tsx` | `useFocusEffect` mematikan fokus kamera & LED torch otomatis begitu pengguna berpindah tab. | **LULUS** |
| **Timer Navigasi, Marker, & Verifikasi** | `app/(tabs)/index.tsx`, `components/map/MapViewLBS.tsx`, `app/(tabs)/profile.tsx` | Seluruh `setTimeout` (`scrollTimer`, `highlightTimer`, `scrollRetryTimerRef`, marker settle timer, `verifyTimerRef`) dibersihkan dengan `clearTimeout` pada cleanup `useEffect`. | **LULUS** |

---

## 3. Profiling & Optimasi 16-Millisecond Mandate (60 FPS)

Target waktu komit per frame pada layar `60 Hz` adalah **`<= 16.67 ms`**. Optimasi yang diterapkan dan terukur pada basis kode:

1. **Zustand UDF Precision Selectors (`stores/useMamoriStore.ts`)**:
   Setiap layar hanya berlangganan slice atomik (`useMamoriStore((s) => s.incidents)`, `s.isOnline`, dll.) sehingga perubahan status banner sinkronisasi tidak me-render ulang peta atau komposer kamera.
2. **Komparator `O(1)` `areIncidentFeedCardPropsEqual` pada `IncidentFeedCard`**:
   Saat pengguna menekan tombol konfirmasi *"Masih ada"* pada 1 laporan, store memperbarui array `incidents` secara immutable. Komparator struktural memastikan **hanya 1 kartu yang berubah** yang di-render ulang, sementara kartu lain di layar melewati rekonsiliasi dalam `< 0.1 ms`.
3. **Kuantisasi Jitter Sub-Meter GPS (`quantizeCampusDistanceMeters`)**:
   Fluktuasi desimal koordinat GPS (misal `142.14 m` ke `142.49 m`) dibulatkan ke meter bulat (`142 m`) sebelum diteruskan ke prop `IncidentFeedCard`, memangkas re-render massal akibat noise sensor GPS.
4. **Windowing & Batching `FlatList` Terukur (`FEED_FLATLIST_PERF_CONFIG` & `REPORTS_FLATLIST_PERF_CONFIG`)**:
   Membatasi `initialNumToRender: 4`, `maxToRenderPerBatch: 4`, `windowSize: 5`, `updateCellsBatchingPeriod: 40`, serta `removeClippedSubviews` pada Android agar komit batch saat gulir cepat tetap ringan di bawah anggaran `16 ms`.
5. **Pembekuan Bitmap Marker Peta (`MapViewLBS.tsx`)**:
   Dibungkus `React.memo` dan membekukan `tracksViewChanges={false}` tepat `450 ms` setelah tanda tangan data marker stabil, menghilangkan beban snapshot bitmap berulang di thread native Google Maps Android.
6. **Animasi Murni UI-Thread (`react-native-reanimated` v4)**:
   Animasi denyut skeleton, pantulan spring tombol *"Masih ada"*, dan shutter kamera berjalan di UI worklet thread tanpa memblokir jembatan JS.

---

## 4. Alur Kerja Vibe Coding & Refleksi Nilai AIK (*Ikhlas, Itqan, Amanah*)

1. **Ikhlas (Orientasi Manfaat Nyata Sivitas & SDG 11)**:
   Pengembangan MAMORI diarahkan murni untuk keselamatan bersama dan ketangguhan fasilitas kampus UMM (mitigasi penghalang jalur evakuasi, lampu koridor padam, drainase tersumbat) dengan akses jelajah publik tanpa hambatan bagi seluruh warga kampus.
2. **Itqan (Ketelitian, Kualitas Presisi, & Bebas Kebocoran)**:
   Diterjemahkan ke dalam disiplin rekayasa perangkat lunak: tidak berhenti pada fitur yang *"sekadar tampil"*, melainkan mengaudit kebocoran watcher GPS asinkron, meniadakan seluruh warning/error ESLint & TypeScript (`0 error, 0 warning`), menjaga kelancaran `60 FPS`, dan membuktikannya lewat **97 unit test terautomasi di 27 suite**.
3. **Amanah (Keamanan Data, Kejujuran Bukti, & Privasi Pengguna)**:
   Menjaga kepercayaan pengguna dengan mengenkripsi token sesi di `expo-secure-store`, membatasi pengambilan foto langsung dari kamera lapangan (mencegah manipulasi foto lama), meminta izin sensor secara transparan (*Just-In-Time*), memvalidasi domain email resmi kampus UMM, dan tidak pernah menyimpan kredensial rahasia di dalam kode sumber.
