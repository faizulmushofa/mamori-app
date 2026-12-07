-- =====================================================================
-- MAMORI — Data Awal (Seed Data)
-- Berisi: Akun Demo (Student, Staff, Admin), Master Unit, dan Kesiapsiagaan Kampus
-- =====================================================================

-- 1. MASTER UNITS
insert into public.units (id, name, unit_type)
values
  ('11111111-1111-1111-1111-111111111111', 'Biro Sarana dan Prasarana (Sarpras)', 'sarpras'),
  ('22222222-2222-2222-2222-222222222222', 'Unit Keselamatan dan Kesehatan Kerja (K3)', 'k3'),
  ('33333333-3333-3333-3333-333333333333', 'Unit Keamanan Kampus (Satpam)', 'satpam')
on conflict (id) do nothing;

-- 2. AKUN DEMO PERMANEN (Password: Mamori2026! untuk semua akun demo)
-- Mahasiswa Demo
insert into auth.users (
  id, instance_id, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud
) values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '00000000-0000-0000-0000-000000000000',
  'student@mamori.ac.id',
  crypt('Mamori2026!', gen_salt('bf')),
  now(),
  '', '', '', '',
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Ahmad Faizul (Mahasiswa)","name":"Ahmad Faizul"}',
  now(),
  now(),
  'authenticated',
  'authenticated'
) on conflict (id) do nothing;

insert into auth.identities (
  id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  jsonb_build_object('sub', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'email', 'student@mamori.ac.id'),
  'email',
  now(),
  now(),
  now()
) on conflict (provider_id, provider) do nothing;

-- Staf Sarpras Demo
insert into auth.users (
  id, instance_id, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud
) values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  '00000000-0000-0000-0000-000000000000',
  'staff@mamori.ac.id',
  crypt('Mamori2026!', gen_salt('bf')),
  now(),
  '', '', '', '',
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Budi Santoso (Staf Sarpras)","name":"Budi Santoso"}',
  now(),
  now(),
  'authenticated',
  'authenticated'
) on conflict (id) do nothing;

insert into auth.identities (
  id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  jsonb_build_object('sub', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'email', 'staff@mamori.ac.id'),
  'email',
  now(),
  now(),
  now()
) on conflict (provider_id, provider) do nothing;

-- Admin Kampus Demo
insert into auth.users (
  id, instance_id, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud
) values (
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  '00000000-0000-0000-0000-000000000000',
  'admin@mamori.ac.id',
  crypt('Mamori2026!', gen_salt('bf')),
  now(),
  '', '', '', '',
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Administrator MAMORI","name":"Admin"}',
  now(),
  now(),
  'authenticated',
  'authenticated'
) on conflict (id) do nothing;

insert into auth.identities (
  id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values (
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  jsonb_build_object('sub', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'email', 'admin@mamori.ac.id'),
  'email',
  now(),
  now(),
  now()
) on conflict (provider_id, provider) do nothing;

-- Tetapkan Role Khusus untuk Staf dan Admin (Mahasiswa otomatis dapat role 'student' dari trigger)
update public.user_roles
set is_primary = false
where user_id in (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'cccccccc-cccc-cccc-cccc-cccccccccccc'
)
  and role = 'student';

insert into public.user_roles (user_id, role, is_primary)
values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'staff', true),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'admin', true)
on conflict (user_id, role) do update set is_primary = true;

-- 3. DATA KESIAPSIAGAAN KAMPUS (P0) — UMM Kampus III Terpadu (Survey OpenStreetMap)
-- Aset Kesiapsiagaan Statis (Titik Kumpul, APAR, P3K, AED, Tangga Darurat)
insert into public.safety_assets (name, asset_type, geometry, condition_status)
values
  (
    'Titik Kumpul Utama Helipad UMM Kampus III',
    'assembly_point',
    extensions.st_setsrid(extensions.st_makepoint(112.597235, -7.921711), 4326),
    'good'
  ),
  (
    'Titik Kumpul Pelataran UMM Dome',
    'assembly_point',
    extensions.st_setsrid(extensions.st_makepoint(112.595556, -7.919634), 4326),
    'good'
  ),
  (
    'APAR Lobi Utama GKB I',
    'apar',
    extensions.st_setsrid(extensions.st_makepoint(112.598186, -7.920663), 4326),
    'good'
  ),
  (
    'Kotak P3K Pos Keamanan Gerbang Tlogomas (Masjid AR Fachruddin)',
    'p3k',
    extensions.st_setsrid(extensions.st_makepoint(112.595863, -7.921255), 4326),
    'good'
  ),
  (
    'AED Sentral Gedung Rektorat / BAU UMM',
    'aed',
    extensions.st_setsrid(extensions.st_makepoint(112.598102, -7.921686), 4326),
    'good'
  ),
  (
    'Tangga Darurat GKB III Sayap Timur',
    'emergency_stairs',
    extensions.st_setsrid(extensions.st_makepoint(112.599301, -7.921182), 4326),
    'good'
  );

-- Jalur Evakuasi UMM Kampus III
insert into public.evacuation_routes (name, geometry, condition_status)
values
  (
    'Jalur Evakuasi GKB III & GKB IV ke Titik Kumpul Helipad',
    extensions.st_setsrid(
      extensions.st_geomfromtext('LINESTRING(112.600061 -7.921920, 112.599301 -7.921182, 112.598102 -7.921686, 112.597235 -7.921711)'),
      4326
    ),
    'good'
  ),
  (
    'Jalur Evakuasi Perpustakaan Pusat ke Pelataran UMM Dome',
    extensions.st_setsrid(
      extensions.st_geomfromtext('LINESTRING(112.596931 -7.920614, 112.596250 -7.920120, 112.595556 -7.919634)'),
      4326
    ),
    'good'
  );

-- Area Rawan Bencana (Risk Zones Geofencing — UMM Kampus III)
insert into public.risk_zones (name, hazard_type, risk_level, area)
values
  (
    'Zona Rawan Genangan Drainase Depan Perpustakaan Pusat UMM',
    'flood',
    'medium',
    extensions.st_setsrid(
      extensions.st_geomfromtext('POLYGON((112.596650 -7.920850, 112.597200 -7.920850, 112.597200 -7.920380, 112.596650 -7.920380, 112.596650 -7.920850))'),
      4326
    )
  ),
  (
    'Zona Pohon Rindang Berisiko Tumbang Jalur Danau & Aliran Brantas',
    'other',
    'low',
    extensions.st_setsrid(
      extensions.st_geomfromtext('POLYGON((112.597850 -7.921350, 112.598550 -7.921350, 112.598550 -7.920880, 112.597850 -7.920880, 112.597850 -7.921350))'),
      4326
    )
  );
