-- =====================================================================
-- MAMORI — Migrasi Milestone 3 (Pertemuan 11)
-- Fitur: View PostGIS Teroptimasi (security_invoker), RPC Konfirmasi Upvote,
--        Dukungan Judul/Lokasi Gedung UMM, & Publikasi Supabase Realtime
-- =====================================================================

-- 1. Kolom tambahan opsional pada incidents untuk judul tajam & label gedung kampus
alter table public.incidents
  add column if not exists title varchar(140),
  add column if not exists location_label varchar(120);

-- 2. View Lini Masa & Peta dengan ekstraksi koordinat PostGIS (ST_X / ST_Y)
-- Wajib memakai security_invoker = true (PostgreSQL 15+) agar RLS tabel dasar tetap berlaku
create or replace view public.incidents_feed_view
with (security_invoker = true) as
select
  i.id,
  coalesce(
    nullif(trim(i.title), ''),
    left(coalesce(r_init.description, 'Laporan Infrastruktur Kampus'), 90)
  ) as title,
  coalesce(r_init.description, i.title, '') as description,
  i.category,
  i.severity,
  i.status,
  i.blocks_evacuation,
  i.location_label,
  extensions.st_y(i.location::geometry) as latitude,
  extensions.st_x(i.location::geometry) as longitude,
  i.created_by as reporter_id,
  coalesce(p.name, 'Sivitas UMM') as reporter_name,
  p.avatar_url as reporter_avatar_url,
  i.verification_source,
  att.storage_path as photo_storage_path,
  (
    1 + coalesce((
      select count(*)::int
      from public.reports rc
      where rc.incident_id = i.id
        and rc.report_type = 'confirmation'
    ), 0)
  ) as confirmations_count,
  coalesce((
    select count(*)::int
    from public.reports ru
    where ru.incident_id = i.id
      and ru.report_type in ('new_evidence', 'update', 'resolution')
  ), 0) as comments_count,
  i.created_at,
  i.updated_at
from public.incidents i
left join public.profiles p
  on p.id = i.created_by
left join lateral (
  select r.id, r.description
  from public.reports r
  where r.incident_id = i.id
    and r.report_type = 'initial'
  order by r.created_at asc
  limit 1
) r_init on true
left join lateral (
  select a.storage_path
  from public.report_attachments a
  where a.report_id = r_init.id
    and a.photo_status = 'ready'
  order by a.created_at desc
  limit 1
) att on true
where i.merged_into_id is null;

grant select on public.incidents_feed_view to anon, authenticated;

-- 3. Policy DELETE pada konfirmasi milik sendiri agar pengguna dapat batal upvote
drop policy if exists "Users can delete own confirmation reports" on public.reports;
create policy "Users can delete own confirmation reports"
  on public.reports for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    and report_type = 'confirmation'
  );

-- 4. RPC submit_report_v2 (Mendukung p_title dan p_location_label secara atomik)
create or replace function public.submit_report_v2(
  p_title varchar(140),
  p_description varchar(280),
  p_category public.incident_category,
  p_longitude double precision,
  p_latitude double precision,
  p_severity public.incident_severity default 'medium',
  p_blocks_evacuation boolean default false,
  p_location_label varchar(120) default null,
  p_incident_id uuid default null,
  p_photo_file_bytes integer default null,
  p_photo_mime varchar(50) default null
)
returns jsonb as $$
declare
  v_result jsonb;
  v_incident_id uuid;
begin
  v_result := public.submit_report(
    p_category := p_category,
    p_longitude := p_longitude,
    p_latitude := p_latitude,
    p_severity := p_severity,
    p_description := p_description,
    p_blocks_evacuation := p_blocks_evacuation,
    p_incident_id := p_incident_id,
    p_report_type := case when p_incident_id is null then 'initial'::public.report_type else 'new_evidence'::public.report_type end,
    p_photo_file_bytes := p_photo_file_bytes,
    p_photo_mime := p_photo_mime
  );

  v_incident_id := (v_result->>'incident_id')::uuid;

  if p_incident_id is null and v_incident_id is not null then
    update public.incidents
    set title = nullif(trim(p_title), ''),
        location_label = nullif(trim(p_location_label), '')
    where id = v_incident_id;
  end if;

  return v_result;
end;
$$ language plpgsql security invoker set search_path = public;

-- 5. RPC toggle_incident_confirmation ("Masih ada" 1-tap toggle — PRD F-20 & F-22)
create or replace function public.toggle_incident_confirmation(
  p_incident_id uuid
)
returns jsonb as $$
declare
  v_caller_id uuid;
  v_existing_id uuid;
  v_upvoted boolean;
  v_total integer;
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null then
    raise exception 'Unauthorized: Masuk ke akun kampus untuk memberikan konfirmasi.';
  end if;

  select id into v_existing_id
  from public.reports
  where incident_id = p_incident_id
    and user_id = v_caller_id
    and report_type = 'confirmation'
  limit 1;

  if v_existing_id is not null then
    delete from public.reports where id = v_existing_id;
    v_upvoted := false;
  else
    insert into public.reports (
      incident_id, user_id, report_type, description, brings_new_info
    ) values (
      p_incident_id, v_caller_id, 'confirmation', 'Konfirmasi masih ada di lokasi', false
    );
    v_upvoted := true;
  end if;

  select 1 + count(*)::int into v_total
  from public.reports
  where incident_id = p_incident_id
    and report_type = 'confirmation';

  -- Auto-verifikasi komunitas jika dukungan mencapai >= 3 warga (PRD F-22)
  if v_total >= 3 then
    update public.incidents
    set status = case when status = 'reported' then 'verified'::public.incident_status else status end,
        verification_source = coalesce(verification_source, 'komunitas'),
        verified_at = coalesce(verified_at, now()),
        updated_at = now()
    where id = p_incident_id;
  end if;

  return jsonb_build_object(
    'incident_id', p_incident_id,
    'upvoted', v_upvoted,
    'confirmations_count', v_total
  );
end;
$$ language plpgsql security invoker set search_path = public;

-- 6. Pendaftaran Tabel ke Publikasi WebSocket Supabase Realtime (Idempotent)
do $$
begin
  begin
    alter publication supabase_realtime add table public.incidents;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.reports;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.status_events;
  exception when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.notifications;
  exception when duplicate_object then null;
  end;
end $$;
