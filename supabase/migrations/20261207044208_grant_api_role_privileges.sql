-- =====================================================================
-- MAMORI — Eksposur Data API (Privilege GRANT untuk peran anon & authenticated)
-- Catatan: PostgreSQL memeriksa table-level GRANT sebelum mengevaluasi RLS.
-- Seluruh tabel di skema public telah mengaktifkan RLS pada migrasi awal.
-- =====================================================================

grant usage on schema public to anon, authenticated;

-- 1. Akses baca publik (anon & authenticated) sesuai kebijakan RLS SELECT publik
grant select on table
  public.profiles,
  public.user_roles,
  public.units,
  public.incidents,
  public.reports,
  public.report_attachments,
  public.status_events,
  public.safety_assets,
  public.evacuation_routes,
  public.risk_zones,
  public.emergency_events,
  public.announcements,
  public.xp_ledger
to anon, authenticated;

grant select on public.incidents_feed_view to anon, authenticated;

-- 2. Akses baca & tulis khusus pengguna terautentikasi (authenticated)
grant update on table public.profiles to authenticated;
grant insert, update, delete on table public.user_roles to authenticated;
grant insert, update on table public.incidents to authenticated;
grant insert, update, delete on table public.reports to authenticated;
grant insert, update on table public.report_attachments to authenticated;
grant insert on table public.status_events to authenticated;
grant insert on table public.emergency_events to authenticated;
grant insert on table public.announcements to authenticated;

-- Tabel privat (tidak diekspos ke peran anon)
grant select, update on table public.notifications to authenticated;
grant select, insert, update on table public.moderation_flags to authenticated;
grant select, insert, update on table public.safety_checkins to authenticated;
grant select, insert on table public.audit_logs to authenticated;

-- 3. Hak eksekusi RPC atomik untuk pengguna terautentikasi
grant execute on function public.submit_report(
  public.incident_category,
  double precision,
  double precision,
  public.incident_severity,
  varchar,
  boolean,
  uuid,
  public.report_type,
  integer,
  varchar
) to authenticated;

grant execute on function public.submit_report_v2(
  varchar,
  varchar,
  public.incident_category,
  double precision,
  double precision,
  public.incident_severity,
  boolean,
  varchar,
  uuid,
  integer,
  varchar
) to authenticated;

grant execute on function public.confirm_photo_upload(
  uuid,
  varchar
) to authenticated;

grant execute on function public.toggle_incident_confirmation(
  uuid
) to authenticated;
