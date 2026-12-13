-- =====================================================================
-- MAMORI — Data Awal (Seed Data)
-- Berisi: Master Roles, Konfigurasi Default Admin (app_settings), & Akun Demo
-- =====================================================================

-- 1. MASTER ROLES (3NF)
insert into public.roles (id, code, name)
values
  (1, 'student', 'Mahasiswa'),
  (2, 'staff', 'Staf Kampus / Sarpras'),
  (3, 'admin', 'Administrator')
on conflict (id) do update
set code = excluded.code,
    name = excluded.name;

-- 2. KONFIGURASI DEFAULT ADMIN PANEL
insert into public.app_settings (
  id, min_verify_votes, min_resolve_votes, require_resolution_photo,
  duplicate_radius_meters, max_photos_per_incident
)
values (1, 3, 2, true, 10, 5)
on conflict (id) do nothing;

-- 3. AKUN DEMO PERMANEN (Password: Mamori2026! untuk semua akun demo)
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
  '{"full_name":"Ahmad Faizul (Mahasiswa)","name":"Ahmad Faizul","nim":"202310370311001","faculty":"Teknik Informatika"}',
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
  '{"full_name":"Budi Santoso (Staf Sarpras)","name":"Budi Santoso","faculty":"Biro Sarana & Prasarana"}',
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
  '{"full_name":"Administrator MAMORI","name":"Admin","faculty":"Pusat Pengendali Kampus"}',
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

-- Tetapkan Role Staf & Admin di user_roles (Mahasiswa otomatis role_id = 1 dari trigger)
insert into public.user_roles (user_id, role_id)
values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 2),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 3)
on conflict (user_id, role_id) do nothing;
