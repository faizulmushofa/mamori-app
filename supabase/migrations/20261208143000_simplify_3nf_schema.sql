-- =====================================================================
-- MAMORI — Migrasi Penyederhanaan Skema Basis Data ke 8 Tabel (3NF)
-- Menghapus 13 tabel menganggur & kolom blocks_evacuation, memecah
-- roles/user_roles, incident_photos (multi-foto + bukti selesai),
-- incident_confirmations (suara publik), status_events, dan app_settings.
-- =====================================================================

-- 0. Pastikan tipe enum baru tersedia
do $$
begin
  if not exists (select 1 from pg_type where typname = 'photo_type') then
    create type public.photo_type as enum ('evidence', 'resolution');
  end if;
  if not exists (select 1 from pg_type where typname = 'confirmation_vote_type') then
    create type public.confirmation_vote_type as enum ('still_there', 'resolved');
  end if;
end $$;

-- 1. MASTER ROLES & TABEL PENGHUBUNG USER_ROLES (3NF)
create table if not exists public.roles (
  id   smallint primary key,
  code varchar(32) not null unique,
  name varchar(80) not null
);

insert into public.roles (id, code, name)
values
  (1, 'student', 'Mahasiswa'),
  (2, 'staff', 'Staf Kampus / Sarpras'),
  (3, 'admin', 'Administrator')
on conflict (id) do update
set code = excluded.code,
    name = excluded.name;

-- Backfill user_roles dari struktur lama (enum user_role -> smallint role_id)
create table if not exists public.user_roles_new (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  role_id     smallint not null references public.roles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'user_roles' and column_name = 'role'
  ) then
    insert into public.user_roles_new (user_id, role_id, assigned_at)
    select distinct
      ur.user_id,
      case
        when ur.role::text = 'admin' then 3
        when ur.role::text in ('staff', 'pengelola') then 2
        else 1
      end as role_id,
      coalesce(ur.granted_at, now())
    from public.user_roles ur
    on conflict (user_id, role_id) do nothing;
  end if;
end $$;

drop table if exists public.user_roles cascade;
alter table public.user_roles_new rename to user_roles;

-- Pastikan setiap profil punya minimal 1 role (default student)
insert into public.user_roles (user_id, role_id)
select p.id, 1
from public.profiles p
where not exists (
  select 1 from public.user_roles ur where ur.user_id = p.id
)
on conflict (user_id, role_id) do nothing;

-- 2. PROFILES: Tambah nim, faculty, bio; hapus kolom mati (xp, reputation, account_status)
alter table public.profiles
  add column if not exists nim varchar(32),
  add column if not exists faculty varchar(120),
  add column if not exists bio varchar(160);

-- Backfill nim/faculty dari auth.users.raw_user_meta_data bila ada
update public.profiles p
set
  nim = coalesce(p.nim, nullif(trim(u.raw_user_meta_data->>'nim'), '')),
  faculty = coalesce(p.faculty, nullif(trim(u.raw_user_meta_data->>'faculty'), ''))
from auth.users u
where u.id = p.id;

alter table public.profiles
  drop column if exists reputation,
  drop column if exists xp,
  drop column if exists account_status;

-- 3. HELPER OTORISASI ROLE & TRIGGER USER BARU
drop function if exists public.has_role(public.user_role[]) cascade;

create or replace function public.has_role(required_roles text[])
returns boolean as $$
begin
  return exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = (select auth.uid())
      and r.code = any(required_roles)
  );
end;
$$ language plpgsql security definer set search_path = public;

create or replace function public.handle_new_user()
returns trigger as $$
declare
  default_name text;
  requested_role text;
  target_role_id smallint;
begin
  default_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    split_part(new.email, '@', 1)
  );

  insert into public.profiles (id, name, email, nim, faculty, avatar_url)
  values (
    new.id,
    default_name,
    new.email,
    nullif(trim(new.raw_user_meta_data->>'nim'), ''),
    nullif(trim(new.raw_user_meta_data->>'faculty'), ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  requested_role := lower(coalesce(new.raw_user_meta_data->>'role', 'student'));
  target_role_id := case when requested_role = 'staff' then 2 else 1 end;

  insert into public.user_roles (user_id, role_id)
  values (new.id, target_role_id)
  on conflict (user_id, role_id) do nothing;

  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- 4. APP_SETTINGS (Konfigurasi Dinamis Admin Panel — Singleton id = 1)
create table if not exists public.app_settings (
  id                       smallint primary key default 1 check (id = 1),
  min_verify_votes         smallint not null default 3 check (min_verify_votes between 1 and 50),
  min_resolve_votes        smallint not null default 2 check (min_resolve_votes between 1 and 50),
  require_resolution_photo boolean not null default true,
  duplicate_radius_meters  smallint not null default 10 check (duplicate_radius_meters between 5 and 100),
  max_photos_per_incident  smallint not null default 5 check (max_photos_per_incident between 1 and 10),
  updated_by               uuid references public.profiles(id) on delete set null,
  updated_at               timestamptz not null default now()
);

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

-- 5. INCIDENTS: Sederhanakan kolom + backfill description dari reports
alter table public.incidents
  add column if not exists description varchar(280);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'incidents' and column_name = 'created_by'
  ) then
    alter table public.incidents rename column created_by to reporter_id;
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'reports'
  ) then
    update public.incidents i
    set
      description = coalesce(
        nullif(trim(i.description), ''),
        (
          select r.description
          from public.reports r
          where r.incident_id = i.id
            and r.report_type = 'initial'
          order by r.created_at asc
          limit 1
        ),
        i.title,
        'Laporan fasilitas kampus'
      ),
      title = coalesce(
        nullif(trim(i.title), ''),
        left(coalesce(i.description, 'Laporan Fasilitas Kampus'), 90)
      );
  end if;
end $$;

update public.incidents
set
  title = coalesce(nullif(trim(title), ''), 'Laporan Fasilitas Kampus'),
  description = coalesce(nullif(trim(description), ''), title, 'Laporan fasilitas kampus');

alter table public.incidents
  alter column title set not null,
  alter column description set not null;

-- 6. INCIDENT_PHOTOS (Multi-Foto + Bukti Gabungan + Foto Selesai)
create table if not exists public.incident_photos (
  id           uuid primary key default gen_random_uuid(),
  incident_id  uuid not null references public.incidents(id) on delete cascade,
  uploaded_by  uuid not null references public.profiles(id) on delete cascade,
  photo_type   public.photo_type not null default 'evidence',
  caption      varchar(140),
  sort_order   smallint not null default 0,
  storage_path text not null unique,
  mime_type    varchar(50) not null,
  file_bytes   integer not null check (file_bytes > 0 and file_bytes <= 10485760),
  photo_status public.photo_status not null default 'pending',
  uploaded_at  timestamptz not null default now()
);

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'report_attachments'
  ) and exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'reports'
  ) then
    insert into public.incident_photos (
      id, incident_id, uploaded_by, photo_type, caption, sort_order,
      storage_path, mime_type, file_bytes, photo_status, uploaded_at
    )
    select
      a.id,
      r.incident_id,
      r.user_id,
      case when r.report_type::text = 'resolution' then 'resolution'::public.photo_type else 'evidence'::public.photo_type end,
      left(nullif(trim(r.description), ''), 140),
      0,
      a.storage_path,
      a.mime_type,
      a.file_bytes,
      a.photo_status,
      coalesce(a.uploaded_at, a.created_at, now())
    from public.report_attachments a
    join public.reports r on r.id = a.report_id
    on conflict (storage_path) do nothing;
  end if;
end $$;

-- 7. INCIDENT_CONFIRMATIONS (Suara Publik "Masih Ada" vs "Sudah Beres")
create table if not exists public.incident_confirmations (
  incident_id uuid not null references public.incidents(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  vote_type   public.confirmation_vote_type not null default 'still_there',
  created_at  timestamptz not null default now(),
  primary key (incident_id, user_id)
);

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'reports'
  ) then
    insert into public.incident_confirmations (incident_id, user_id, vote_type, created_at)
    select distinct on (r.incident_id, r.user_id)
      r.incident_id,
      r.user_id,
      'still_there'::public.confirmation_vote_type,
      r.created_at
    from public.reports r
    where r.report_type = 'confirmation'
    on conflict (incident_id, user_id) do nothing;
  end if;
end $$;

-- 8. STATUS_EVENTS: Hapus kolom from_status redundan & rename to_status -> status
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'status_events' and column_name = 'to_status'
  ) then
    alter table public.status_events rename column to_status to status;
  end if;
end $$;

alter table public.status_events
  drop column if exists from_status;

-- 9. HAPUS VIEW LAMA, TABEL MENGANGGUR, & KOLOM TIDAK TERPAKAI
drop view if exists public.incidents_feed_view cascade;

drop table if exists public.report_attachments cascade;
drop table if exists public.reports cascade;
drop table if exists public.units cascade;
drop table if exists public.safety_assets cascade;
drop table if exists public.evacuation_routes cascade;
drop table if exists public.risk_zones cascade;
drop table if exists public.notifications cascade;
drop table if exists public.moderation_flags cascade;
drop table if exists public.audit_logs cascade;
drop table if exists public.safety_checkins cascade;
drop table if exists public.announcements cascade;
drop table if exists public.emergency_events cascade;
drop table if exists public.xp_ledger cascade;

alter table public.incidents
  drop column if exists blocks_evacuation,
  drop column if exists assigned_unit_id,
  drop column if exists merged_into_id,
  drop column if exists verification_source,
  drop column if exists verified_at,
  drop column if exists resolution_notes;

-- Hapus enum yang sudah tidak digunakan
drop type if exists public.user_role cascade;
drop type if exists public.account_status cascade;
drop type if exists public.report_type cascade;
drop type if exists public.asset_type cascade;
drop type if exists public.asset_condition cascade;
drop type if exists public.route_condition cascade;
drop type if exists public.hazard_type cascade;
drop type if exists public.risk_level cascade;
drop type if exists public.emergency_type cascade;
drop type if exists public.checkin_status cascade;
drop type if exists public.help_category cascade;
drop type if exists public.xp_source cascade;
drop type if exists public.flag_target cascade;
drop type if exists public.flag_status cascade;

-- 10. INDEKS PERFORMA
create index if not exists idx_incidents_status_created on public.incidents (status, category, created_at desc);
create index if not exists idx_incidents_reporter on public.incidents (reporter_id);
create index if not exists idx_incident_photos_incident on public.incident_photos (incident_id, photo_status, sort_order);
create index if not exists idx_incident_photos_uploader on public.incident_photos (uploaded_by, uploaded_at desc);
create index if not exists idx_confirmations_vote on public.incident_confirmations (incident_id, vote_type);

-- 11. VIEW LINI MASA & PROGRES PUBLIK (Database menghitung target dari app_settings)
create or replace view public.incidents_feed_view
with (security_invoker = true) as
select
  i.id,
  i.title,
  i.description,
  i.category,
  i.severity,
  i.status,
  i.location_label,
  extensions.st_y(i.location::geometry) as latitude,
  extensions.st_x(i.location::geometry) as longitude,
  i.reporter_id,
  coalesce(p.name, 'Sivitas UMM') as reporter_name,
  p.avatar_url as reporter_avatar_url,
  case
    when exists (
      select 1
      from public.status_events se
      join public.user_roles ur on ur.user_id = se.changed_by
      join public.roles r on r.id = ur.role_id
      where se.incident_id = i.id
        and se.status in ('verified', 'in_progress', 'resolved')
        and r.code in ('staff', 'admin')
    ) then 'resmi'
    when i.status in ('verified', 'in_progress', 'resolved') then 'komunitas'
    else null
  end as verification_source,
  (
    select ip.storage_path
    from public.incident_photos ip
    where ip.incident_id = i.id
      and ip.photo_status = 'ready'
      and ip.photo_type = 'evidence'
    order by ip.sort_order asc, ip.uploaded_at asc
    limit 1
  ) as photo_storage_path,
  (
    select ip.storage_path
    from public.incident_photos ip
    where ip.incident_id = i.id
      and ip.photo_status = 'ready'
      and ip.photo_type = 'resolution'
    order by ip.uploaded_at desc
    limit 1
  ) as resolution_photo_storage_path,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', ip.id,
        'storage_path', ip.storage_path,
        'photo_type', ip.photo_type,
        'caption', ip.caption,
        'uploaded_by', ip.uploaded_by,
        'uploader_name', coalesce(up.name, 'Sivitas UMM'),
        'uploaded_at', ip.uploaded_at
      )
      order by
        case when ip.photo_type = 'evidence' then 0 else 1 end asc,
        ip.sort_order asc,
        ip.uploaded_at asc
    )
    from public.incident_photos ip
    left join public.profiles up on up.id = ip.uploaded_by
    where ip.incident_id = i.id
      and ip.photo_status = 'ready'
  ), '[]'::jsonb) as photos,
  (
    1 + coalesce((
      select count(*)::int
      from public.incident_confirmations ic
      where ic.incident_id = i.id
        and ic.vote_type = 'still_there'
    ), 0)
  ) as confirmations_count,
  coalesce((
    select count(*)::int
    from public.incident_confirmations ic
    where ic.incident_id = i.id
      and ic.vote_type = 'resolved'
  ), 0) as resolve_votes_count,
  exists (
    select 1
    from public.incident_photos ip
    where ip.incident_id = i.id
      and ip.photo_status = 'ready'
      and ip.photo_type = 'resolution'
  ) as has_resolution_photo,
  cfg.min_verify_votes as verify_target,
  cfg.min_resolve_votes as resolve_target,
  cfg.require_resolution_photo,
  cfg.duplicate_radius_meters,
  cfg.max_photos_per_incident,
  i.created_at,
  i.updated_at
from public.incidents i
left join public.profiles p on p.id = i.reporter_id
cross join public.app_settings cfg
where cfg.id = 1;

-- 12. ATOMIC RPC FUNCTIONS (SECURITY INVOKER)
drop function if exists public.submit_report(public.incident_category, double precision, double precision, public.incident_severity, varchar, boolean, uuid, public.report_type, integer, varchar);
drop function if exists public.submit_report_v2(varchar, varchar, public.incident_category, double precision, double precision, public.incident_severity, boolean, varchar, uuid, integer, varchar);
drop function if exists public.confirm_photo_upload(uuid, varchar);
drop function if exists public.toggle_incident_confirmation(uuid);

-- RPC 1: submit_report_v2 (Membuat insiden baru atau menggabungkan foto ke insiden yang ada)
create or replace function public.submit_report_v2(
  p_title varchar(140),
  p_description varchar(280),
  p_category public.incident_category,
  p_longitude double precision,
  p_latitude double precision,
  p_severity public.incident_severity default 'medium',
  p_location_label varchar(120) default null,
  p_incident_id uuid default null,
  p_photo_type public.photo_type default 'evidence',
  p_photo_caption varchar(140) default null,
  p_photo_file_bytes integer default null,
  p_photo_mime varchar(50) default null
)
returns jsonb as $$
declare
  v_caller_id uuid;
  v_incident_id uuid;
  v_photo_id uuid := null;
  v_storage_path text := null;
  v_location extensions.geometry(Point, 4326);
  v_max_photos smallint;
  v_current_photos integer;
  v_next_order smallint;
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null then
    raise exception 'Unauthorized: Operasi memerlukan autentikasi login.';
  end if;

  if p_incident_id is null then
    v_location := extensions.st_setsrid(extensions.st_makepoint(p_longitude, p_latitude), 4326);

    insert into public.incidents (
      reporter_id, title, description, category, severity, status, location, location_label
    ) values (
      v_caller_id,
      coalesce(nullif(trim(p_title), ''), left(trim(p_description), 90), 'Laporan Fasilitas Kampus'),
      coalesce(nullif(trim(p_description), ''), trim(p_title), 'Laporan lapangan sivitas UMM'),
      p_category,
      p_severity,
      'reported',
      v_location,
      nullif(trim(p_location_label), '')
    ) returning id into v_incident_id;

    insert into public.status_events (incident_id, status, changed_by, note)
    values (v_incident_id, 'reported', v_caller_id, 'Laporan awal dibuat sivitas');
  else
    v_incident_id := p_incident_id;
  end if;

  if p_photo_file_bytes is not null and p_photo_mime is not null then
    select max_photos_per_incident into v_max_photos from public.app_settings where id = 1;
    select count(*)::int, coalesce(max(sort_order) + 1, 0)::smallint
      into v_current_photos, v_next_order
    from public.incident_photos
    where incident_id = v_incident_id
      and photo_status <> 'failed';

    if v_current_photos >= coalesce(v_max_photos, 5) then
      raise exception 'Batas maksimal % foto per laporan telah tercapai.', coalesce(v_max_photos, 5);
    end if;

    v_storage_path := v_caller_id::text || '/' || gen_random_uuid()::text ||
      case
        when p_photo_mime = 'image/png' then '.png'
        when p_photo_mime = 'image/webp' then '.webp'
        else '.jpg'
      end;

    insert into public.incident_photos (
      incident_id, uploaded_by, photo_type, caption, sort_order,
      storage_path, mime_type, file_bytes, photo_status
    ) values (
      v_incident_id,
      v_caller_id,
      p_photo_type,
      nullif(trim(p_photo_caption), ''),
      v_next_order,
      v_storage_path,
      p_photo_mime,
      p_photo_file_bytes,
      'pending'
    ) returning id into v_photo_id;
  end if;

  return jsonb_build_object(
    'incident_id', v_incident_id,
    'attachment_id', v_photo_id,
    'storage_path', v_storage_path
  );
end;
$$ language plpgsql security invoker set search_path = public;

-- Helper internal transisi status otomatis oleh konsensus publik (terbatas pada status)
create or replace function public.promote_incident_status_internal(
  p_incident_id uuid,
  p_new_status public.incident_status,
  p_changed_by uuid,
  p_note varchar(240)
)
returns void as $$
begin
  update public.incidents
  set status = p_new_status,
      updated_at = now()
  where id = p_incident_id;

  insert into public.status_events (incident_id, status, changed_by, note)
  values (p_incident_id, p_new_status, p_changed_by, p_note);
end;
$$ language plpgsql security definer set search_path = public;

revoke all on function public.promote_incident_status_internal(uuid, public.incident_status, uuid, varchar) from public, anon, authenticated;

-- RPC 2: confirm_photo_upload (Konfirmasi upload selesai + evaluasi auto-resolved)
create or replace function public.confirm_photo_upload(
  p_attachment_id uuid
)
returns jsonb as $$
declare
  v_caller_id uuid;
  v_photo record;
  v_incident record;
  v_cfg record;
  v_resolve_votes integer;
  v_is_privileged boolean;
  v_became_resolved boolean := false;
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null then
    raise exception 'Unauthorized.';
  end if;

  select * into v_photo
  from public.incident_photos
  where id = p_attachment_id;

  if v_photo is null or v_photo.uploaded_by <> v_caller_id then
    raise exception 'Forbidden: Anda bukan pengunggah berkas foto ini.';
  end if;

  update public.incident_photos
  set photo_status = 'ready',
      uploaded_at = now()
  where id = p_attachment_id;

  -- Jika foto yang diunggah adalah bukti selesai ('resolution'), catat suara & cek konsensus
  if v_photo.photo_type = 'resolution' then
    select * into v_incident from public.incidents where id = v_photo.incident_id;
    select * into v_cfg from public.app_settings where id = 1;

    insert into public.incident_confirmations (incident_id, user_id, vote_type)
    values (v_photo.incident_id, v_caller_id, 'resolved')
    on conflict (incident_id, user_id) do update
      set vote_type = 'resolved',
          created_at = now();

    select count(*)::int into v_resolve_votes
    from public.incident_confirmations
    where incident_id = v_photo.incident_id
      and vote_type = 'resolved';

    v_is_privileged :=
      (v_incident.reporter_id = v_caller_id) or
      public.has_role(array['staff', 'admin']);

    if v_incident.status <> 'resolved' and (
      v_is_privileged or v_resolve_votes >= coalesce(v_cfg.min_resolve_votes, 2)
    ) then
      perform public.promote_incident_status_internal(
        v_photo.incident_id,
        'resolved',
        v_caller_id,
        case
          when v_is_privileged then 'Ditandai selesai dengan foto bukti perbaikan'
          else 'Selesai oleh konsensus sivitas dengan foto bukti perbaikan'
        end
      );
      v_became_resolved := true;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'incident_id', v_photo.incident_id,
    'resolved', v_became_resolved
  );
end;
$$ language plpgsql security invoker set search_path = public;

-- RPC 3: toggle_incident_confirmation (Suara publik 'still_there' & 'resolved' membaca app_settings)
create or replace function public.toggle_incident_confirmation(
  p_incident_id uuid,
  p_vote_type public.confirmation_vote_type default 'still_there'
)
returns jsonb as $$
declare
  v_caller_id uuid;
  v_existing public.confirmation_vote_type;
  v_voted boolean := false;
  v_still_there_total integer;
  v_resolve_total integer;
  v_has_res_photo boolean;
  v_cfg record;
  v_incident record;
  v_is_privileged boolean;
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null then
    raise exception 'Unauthorized: Masuk ke akun kampus untuk memberikan konfirmasi.';
  end if;

  select * into v_incident from public.incidents where id = p_incident_id;
  if v_incident is null then
    raise exception 'Laporan tidak ditemukan.';
  end if;

  select * into v_cfg from public.app_settings where id = 1;

  select vote_type into v_existing
  from public.incident_confirmations
  where incident_id = p_incident_id
    and user_id = v_caller_id;

  if v_existing = p_vote_type then
    delete from public.incident_confirmations
    where incident_id = p_incident_id
      and user_id = v_caller_id;
    v_voted := false;
  else
    insert into public.incident_confirmations (incident_id, user_id, vote_type)
    values (p_incident_id, v_caller_id, p_vote_type)
    on conflict (incident_id, user_id) do update
      set vote_type = excluded.vote_type,
          created_at = now();
    v_voted := true;
  end if;

  select 1 + count(*)::int into v_still_there_total
  from public.incident_confirmations
  where incident_id = p_incident_id
    and vote_type = 'still_there';

  select count(*)::int into v_resolve_total
  from public.incident_confirmations
  where incident_id = p_incident_id
    and vote_type = 'resolved';

  select exists (
    select 1 from public.incident_photos
    where incident_id = p_incident_id
      and photo_status = 'ready'
      and photo_type = 'resolution'
  ) into v_has_res_photo;

  if p_vote_type = 'still_there'
     and v_incident.status = 'reported'
     and v_still_there_total >= coalesce(v_cfg.min_verify_votes, 3) then
    perform public.promote_incident_status_internal(
      p_incident_id,
      'verified',
      v_caller_id,
      'Terverifikasi otomatis oleh dukungan komunitas'
    );
  elsif p_vote_type = 'resolved' and v_incident.status <> 'resolved' then
    v_is_privileged :=
      (v_incident.reporter_id = v_caller_id) or
      public.has_role(array['staff', 'admin']);

    if (not coalesce(v_cfg.require_resolution_photo, true) or v_has_res_photo)
       and (v_is_privileged or v_resolve_total >= coalesce(v_cfg.min_resolve_votes, 2)) then
      perform public.promote_incident_status_internal(
        p_incident_id,
        'resolved',
        v_caller_id,
        'Dinyatakan selesai oleh suara warga kampus'
      );
    end if;
  end if;

  select status into v_incident.status from public.incidents where id = p_incident_id;

  return jsonb_build_object(
    'incident_id', p_incident_id,
    'vote_type', p_vote_type,
    'upvoted', (p_vote_type = 'still_there' and v_voted),
    'resolved_voted', (p_vote_type = 'resolved' and v_voted),
    'confirmations_count', v_still_there_total,
    'resolve_votes_count', v_resolve_total,
    'status', v_incident.status
  );
end;
$$ language plpgsql security invoker set search_path = public;

-- RPC 4: update_incident_status (Khusus Staf/Admin untuk menandai in_progress / resolved / rejected)
create or replace function public.update_incident_status(
  p_incident_id uuid,
  p_status public.incident_status,
  p_note varchar(240) default null
)
returns boolean as $$
declare
  v_caller_id uuid;
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null or not public.has_role(array['staff', 'admin']) then
    raise exception 'Forbidden: Hanya staf atau admin yang dapat mengubah status secara langsung.';
  end if;

  update public.incidents
  set status = p_status,
      updated_at = now()
  where id = p_incident_id;

  insert into public.status_events (incident_id, status, changed_by, note)
  values (p_incident_id, p_status, v_caller_id, nullif(trim(p_note), ''));

  return true;
end;
$$ language plpgsql security invoker set search_path = public;

-- 13. ROW LEVEL SECURITY (RLS) UNTUK 8 TABEL
alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.user_roles enable row level security;
alter table public.app_settings enable row level security;
alter table public.incidents enable row level security;
alter table public.incident_photos enable row level security;
alter table public.incident_confirmations enable row level security;
alter table public.status_events enable row level security;

-- Bersihkan seluruh policy lama terlebih dahulu
do $$
declare
  pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
  loop
    execute format('drop policy if exists %I on %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  end loop;
end $$;

-- PROFILES
create policy "Profiles viewable by everyone"
  on public.profiles for select to anon, authenticated using (true);
create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ROLES & USER_ROLES
create policy "Roles viewable by everyone"
  on public.roles for select to anon, authenticated using (true);
create policy "User roles viewable by everyone"
  on public.user_roles for select to anon, authenticated using (true);
create policy "Only admin can manage user roles"
  on public.user_roles for all to authenticated
  using (public.has_role(array['admin']))
  with check (public.has_role(array['admin']));

-- APP_SETTINGS (Dibaca server view, hanya Admin yang bisa mengubah)
create policy "App settings readable for view evaluation"
  on public.app_settings for select to anon, authenticated using (true);
create policy "Only admin can update app settings"
  on public.app_settings for update to authenticated
  using (public.has_role(array['admin']))
  with check (public.has_role(array['admin']));

-- INCIDENTS
create policy "Incidents viewable by everyone"
  on public.incidents for select to anon, authenticated using (true);
create policy "Authenticated users can create incidents"
  on public.incidents for insert to authenticated
  with check ((select auth.uid()) = reporter_id);
create policy "Reporter or staff/admin can update incidents"
  on public.incidents for update to authenticated
  using ((select auth.uid()) = reporter_id or public.has_role(array['staff', 'admin']))
  with check ((select auth.uid()) = reporter_id or public.has_role(array['staff', 'admin']));

-- INCIDENT_PHOTOS
create policy "Ready photos viewable by everyone"
  on public.incident_photos for select to anon, authenticated
  using (photo_status = 'ready' or uploaded_by = (select auth.uid()));
create policy "Authenticated users can add incident photos"
  on public.incident_photos for insert to authenticated
  with check ((select auth.uid()) = uploaded_by);
create policy "Uploader can update own photo status"
  on public.incident_photos for update to authenticated
  using ((select auth.uid()) = uploaded_by)
  with check ((select auth.uid()) = uploaded_by);

-- INCIDENT_CONFIRMATIONS
create policy "Confirmations viewable by everyone"
  on public.incident_confirmations for select to anon, authenticated using (true);
create policy "Authenticated users can vote"
  on public.incident_confirmations for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update own vote"
  on public.incident_confirmations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can remove own vote"
  on public.incident_confirmations for delete to authenticated
  using ((select auth.uid()) = user_id);

-- STATUS_EVENTS
create policy "Status events viewable by everyone"
  on public.status_events for select to anon, authenticated using (true);
create policy "Authenticated users can append status events"
  on public.status_events for insert to authenticated
  with check ((select auth.uid()) = changed_by);

-- 14. EXPLICIT DATA API GRANTS
grant usage on schema public to anon, authenticated;

grant select on table
  public.profiles,
  public.roles,
  public.user_roles,
  public.app_settings,
  public.incidents,
  public.incident_photos,
  public.incident_confirmations,
  public.status_events
to anon, authenticated;

grant select on public.incidents_feed_view to anon, authenticated;

grant update on table public.profiles, public.app_settings to authenticated;
grant insert, update, delete on table public.user_roles, public.incident_confirmations to authenticated;
grant insert, update on table public.incidents, public.incident_photos to authenticated;
grant insert on table public.status_events to authenticated;

grant execute on function public.submit_report_v2(
  varchar, varchar, public.incident_category, double precision, double precision,
  public.incident_severity, varchar, uuid, public.photo_type, varchar, integer, varchar
) to authenticated;
grant execute on function public.confirm_photo_upload(uuid) to authenticated;
grant execute on function public.toggle_incident_confirmation(uuid, public.confirmation_vote_type) to authenticated;
grant execute on function public.update_incident_status(uuid, public.incident_status, varchar) to authenticated;

-- 15. SUPABASE REALTIME PUBLICATION
do $$
begin
  begin
    alter publication supabase_realtime add table public.incidents;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.incident_photos;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.incident_confirmations;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.status_events;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.app_settings;
  exception when duplicate_object then null;
  end;
end $$;
