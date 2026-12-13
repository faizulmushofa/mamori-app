# ERD MAMORI — Skema Basis Data Ringkas & Ternormalisasi (3NF)

Basis data: **PostgreSQL 15+ + PostGIS** (Supabase).  
Struktur: **8 Tabel Ramping (3NF)** + **1 View Spasial (`incidents_feed_view`)** — seluruh aturan ambang batas suara publik (*threshold*), kewajiban foto bukti selesai, dan radius deteksi duplikat **tidak di-*hardcode***, melainkan dikendalikan secara dinamis melalui tabel konfigurasi **`app_settings`** khusus Admin.

---

## 1. Diagram Relasi Entitas (ERD)

```mermaid
erDiagram
    PROFILES ||--o{ USER_ROLES : "memiliki"
    ROLES ||--o{ USER_ROLES : "diberikan ke"
    PROFILES ||--o{ APP_SETTINGS : "mengatur (admin)"

    PROFILES ||--o{ INCIDENTS : "membuka laporan"
    PROFILES ||--o{ INCIDENT_PHOTOS : "mengunggah bukti/selesai"
    PROFILES ||--o{ INCIDENT_CONFIRMATIONS : "memberi suara publik"
    PROFILES ||--o{ STATUS_EVENTS : "memicu mutasi status"

    INCIDENTS ||--o{ INCIDENT_PHOTOS : "menggabungkan foto"
    INCIDENTS ||--o{ INCIDENT_CONFIRMATIONS : "divalidasi publik"
    INCIDENTS ||--o{ STATUS_EVENTS : "riwayat status"

    PROFILES {
        uuid id PK "FK -> auth.users.id"
        varchar name "Nama tampilan (dapat diubah)"
        varchar email UK "Email akun"
        varchar nim "NIM / NIP sivitas"
        varchar faculty "Fakultas / Unit"
        varchar bio "Bio singkat profil (maks 160)"
        text avatar_url "Path/URL foto avatar"
        timestamptz created_at
        timestamptz updated_at
    }

    ROLES {
        smallint id PK
        varchar code UK "student | staff | admin"
        varchar name "Nama peran"
    }

    USER_ROLES {
        uuid user_id PK "FK -> profiles.id"
        smallint role_id PK "FK -> roles.id"
        timestamptz assigned_at
    }

    APP_SETTINGS {
        smallint id PK "Singleton (id = 1)"
        smallint min_verify_votes "Ambang suara Masih Ada -> Terverifikasi (default 3)"
        smallint min_resolve_votes "Ambang suara Sudah Beres -> Selesai (default 2)"
        boolean require_resolution_photo "Wajib ada foto bukti selesai (default true)"
        smallint duplicate_radius_meters "Radius deteksi duplikat meter (default 10)"
        smallint max_photos_per_incident "Batas foto per insiden (default 5)"
        uuid updated_by FK "-> profiles.id (admin pengubah)"
        timestamptz updated_at
    }

    INCIDENTS {
        uuid id PK
        uuid reporter_id FK "-> profiles.id (pelapor awal)"
        varchar title "Judul singkat laporan"
        varchar description "Deskripsi lapangan (maks 280)"
        enum category "facility | cleanliness | drainage | tree | electrical | disaster_risk | other"
        enum severity "low | medium | high"
        enum status "reported | verified | in_progress | resolved | rejected"
        geometry location "Point, SRID 4326 (PostGIS)"
        varchar location_label "Gedung / area kampus"
        timestamptz created_at
        timestamptz updated_at
    }

    INCIDENT_PHOTOS {
        uuid id PK
        uuid incident_id FK "-> incidents.id"
        uuid uploaded_by FK "-> profiles.id (siapa pun sivitas)"
        enum photo_type "evidence (masih rusak) | resolution (sudah selesai)"
        varchar caption "Catatan singkat kondisi foto"
        smallint sort_order "Urutan slide carousel (0, 1, 2...)"
        text storage_path UK "Path objek di bucket report-photos"
        varchar mime_type "image/jpeg | image/png | image/webp"
        int file_bytes "0 < bytes <= 10 MB"
        enum photo_status "pending | ready | failed"
        timestamptz uploaded_at
    }

    INCIDENT_CONFIRMATIONS {
        uuid incident_id PK "FK -> incidents.id"
        uuid user_id PK "FK -> profiles.id"
        enum vote_type "still_there (masih ada) | resolved (sudah beres)"
        timestamptz created_at
    }

    STATUS_EVENTS {
        uuid id PK
        uuid incident_id FK "-> incidents.id"
        enum status "Status baru"
        uuid changed_by FK "-> profiles.id"
        varchar note "Catatan mutasi (publik / staf)"
        timestamptz created_at
    }
```

---

## 2. Kontrol Dinamis Admin (`app_settings`) & Alur Suara Publik

1. **Tanpa *Hardcoded Threshold* (`app_settings`)**:
   - Menggunakan pola **Typed Singleton Configuration (`id = 1`)** dengan tipe data ketat (`smallint`, `boolean`, dan `CHECK` constraint), bukan *key-value string* mentah yang rawan salah tipe data.
   - Dilindungi **RLS**: semua pengguna (`anon`, `authenticated`) dapat membaca aturan aktif (`SELECT`), tetapi **hanya pengguna ber-role `admin`** yang dapat mengubah nilai (`UPDATE`) — baik melalui Web Admin Panel nantinya maupun langsung dari panel kontrol Admin di aplikasi mobile.
   - Seluruh RPC database (`toggle_incident_confirmation`, pengunggahan foto bukti selesai) membaca `min_verify_votes`, `min_resolve_votes`, dan `require_resolution_photo` secara *real-time* dari `app_settings`.
2. **Verifikasi Masalah oleh Publik (`still_there` + foto `evidence`)**:
   - Saat jumlah `vote_type = 'still_there'` mencapai **`>= app_settings.min_verify_votes`**, status otomatis naik dari `reported` menjadi **`verified`**.
3. **Penyelesaian Masalah oleh Publik maupun Staf (`resolved` + foto `resolution`)**:
   - Jika ditandai oleh **Pelapor Awal** atau **Staf/Admin** → langsung sah **`resolved` (Selesai)**.
   - Jika oleh **Mahasiswa lain** → otomatis sah menjadi **`resolved`** ketika syarat `app_settings.require_resolution_photo` terpenuhi dan jumlah `vote_type = 'resolved'` mencapai **`>= app_settings.min_resolve_votes`**.

---

## 3. Kepatuhan Normalisasi 3NF

- **1NF**: Seluruh atribut atomik; multi-foto dipecah ke baris `incident_photos`.
- **2NF**: Pada PK komposit `user_roles (user_id, role_id)` dan `incident_confirmations (incident_id, user_id)`, atribut non-kunci bergantung penuh pada keseluruhan kunci gabungan.
- **3NF**:
  - Peran diisolasi ke master `roles` dan dihubungkan `user_roles`.
  - Parameter kebijakan sistem diisolasi di `app_settings` (tidak diduplikasi di tiap baris insiden).
  - Metadata URL/berkas diisolasi ke `incident_photos` (bebas kolom *NULL* pada `incidents`).
  - Total suara `still_there` dan `resolved` tidak disimpan sebagai kolom statis di `incidents`, melainkan dihitung relasional melalui `incidents_feed_view` (`WITH (security_invoker = true)`).
