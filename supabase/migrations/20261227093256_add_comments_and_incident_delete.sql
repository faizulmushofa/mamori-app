-- =====================================================================
-- MAMORI — Tambah Fitur Komentar (incident_comments) & Hapus Postingan
-- =====================================================================

-- 1. Tabel incident_comments (3NF, cascade hapus saat incident/user dihapus)
create table if not exists public.incident_comments (
  id          uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  body        varchar(500) not null check (char_length(trim(body)) > 0),
  created_at  timestamptz not null default now()
);

create index if not exists idx_incident_comments_incident_created
  on public.incident_comments (incident_id, created_at asc);

alter table public.incident_comments enable row level security;

drop policy if exists "Comments viewable by everyone" on public.incident_comments;
create policy "Comments viewable by everyone"
  on public.incident_comments for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can add comments" on public.incident_comments;
create policy "Authenticated users can add comments"
  on public.incident_comments for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users or admin can delete own comments" on public.incident_comments;
create policy "Users or admin can delete own comments"
  on public.incident_comments for delete
  to authenticated
  using ((select auth.uid()) = user_id or public.has_role(array['admin']));

grant select on table public.incident_comments to anon, authenticated;
grant insert, delete on table public.incident_comments to authenticated;

-- 2. Policy DELETE untuk tabel incidents (khusus pemilik laporan atau admin)
drop policy if exists "Reporter or admin can delete incidents" on public.incidents;
create policy "Reporter or admin can delete incidents"
  on public.incidents for delete
  to authenticated
  using ((select auth.uid()) = reporter_id or public.has_role(array['admin']));

grant delete on table public.incidents to authenticated;

-- 3. Perbarui incidents_feed_view agar menyertakan comments_count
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
        and (i.reporter_id is null or ic.user_id <> i.reporter_id)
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
  i.updated_at,
  coalesce((
    select count(*)::int
    from public.incident_comments c
    where c.incident_id = i.id
  ), 0) as comments_count
from public.incidents i
left join public.profiles p on p.id = i.reporter_id
cross join public.app_settings cfg
where cfg.id = 1;

grant select on public.incidents_feed_view to anon, authenticated;

-- 4. Aktifkan Realtime untuk incident_comments
do $$
begin
  begin
    alter publication supabase_realtime add table public.incident_comments;
  exception when duplicate_object then null;
  end;
end $$;
