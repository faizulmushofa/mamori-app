-- =====================================================================
-- MAMORI — Cegah Pelapor Memberi Dukungan Ganda ('still_there') pada Laporannya Sendiri
-- Pelapor awal sudah dihitung sebagai 1 dukungan awal (1 + count(*)).
-- =====================================================================

-- 1. Bersihkan jika pernah ada baris self-upvote 'still_there' oleh pelapor sendiri
delete from public.incident_confirmations ic
using public.incidents i
where ic.incident_id = i.id
  and ic.vote_type = 'still_there'
  and i.reporter_id is not null
  and ic.user_id = i.reporter_id;

-- 2. Perbarui incidents_feed_view agar confirmations_count mengecualikan reporter_id dari tambahan count(*)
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
  i.updated_at
from public.incidents i
left join public.profiles p on p.id = i.reporter_id
cross join public.app_settings cfg
where cfg.id = 1;

grant select on public.incidents_feed_view to anon, authenticated;

-- 3. Perbarui RPC toggle_incident_confirmation agar menolak penambahan 'still_there' oleh pelapor sendiri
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

  -- Pelapor sudah otomatis dihitung sebagai 1 dukungan awal ('still_there')
  if p_vote_type = 'still_there' and v_incident.reporter_id = v_caller_id then
    delete from public.incident_confirmations
    where incident_id = p_incident_id
      and user_id = v_caller_id
      and vote_type = 'still_there';

    select 1 + count(*)::int into v_still_there_total
    from public.incident_confirmations
    where incident_id = p_incident_id
      and vote_type = 'still_there'
      and user_id <> v_caller_id;

    select count(*)::int into v_resolve_total
    from public.incident_confirmations
    where incident_id = p_incident_id
      and vote_type = 'resolved';

    return jsonb_build_object(
      'incident_id', p_incident_id,
      'vote_type', p_vote_type,
      'upvoted', true,
      'is_own_report', true,
      'resolved_voted', false,
      'confirmations_count', v_still_there_total,
      'resolve_votes_count', v_resolve_total,
      'status', v_incident.status
    );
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
    and vote_type = 'still_there'
    and (v_incident.reporter_id is null or user_id <> v_incident.reporter_id);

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
