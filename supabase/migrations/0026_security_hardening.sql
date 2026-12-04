-- ═══════════════════════════════════════════════════════════════════════════
-- 0026 — Security hardening. Safe to run once in the SQL editor (idempotent).
--
-- 1. Admin access is decided by user_roles only (admin | editor), the same
--    check the admin UI already uses. Email/domain checks on JWT claims are
--    removed from RLS: an email claim is only as trustworthy as the project's
--    sign-up settings (with password sign-up + auto-confirm, anyone could sign
--    up as x@productimpactpod.com).
-- 2. auto_assign_admin only grants roles to Google sign-ins (Google verifies
--    the address), never to email/password sign-ups.
-- 3. Existing Google accounts for the known admins are backfilled into
--    user_roles first, so nobody is locked out.
-- 4. Unpublished social drafts are no longer publicly readable.
-- 5. Length/format limits on the anonymously writable tables.
-- 6. search_path pinned on SECURITY DEFINER functions; the scheduled-publish
--    RPC is no longer callable with the public anon key.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 3. Backfill admin roles BEFORE tightening anything ──────────────────────
insert into public.user_roles (user_id, role)
select u.id, 'admin'::public.app_role
from auth.users u
where lower(u.email) in ('arpy@ph1.ca', 'brittany@ph1.ca', 'info@productimpactpod.com')
  and (
    u.raw_app_meta_data ->> 'provider' = 'google'
    or coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb) ? 'google'
  )
on conflict (user_id, role) do nothing;

-- ── 1. Role-only admin predicate ────────────────────────────────────────────
create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.has_role(auth.uid(), 'admin'), false)
      or coalesce(public.has_role(auth.uid(), 'editor'), false);
$$;

revoke execute on function public.is_site_admin() from anon, public;
grant execute on function public.is_site_admin() to authenticated;

-- Replace every email-based policy with is_site_admin(). Each block is
-- skipped if its table doesn't exist in this project.
do $$
begin
  if to_regclass('public.surveys') is not null then
    drop policy if exists "Admin write surveys" on public.surveys;
    create policy "Admin write surveys" on public.surveys
      for all to authenticated
      using (public.is_site_admin()) with check (public.is_site_admin());
  end if;

  if to_regclass('public.survey_responses') is not null then
    drop policy if exists "Admin read responses" on public.survey_responses;
    drop policy if exists "Admin delete responses" on public.survey_responses;
    create policy "Admin read responses" on public.survey_responses
      for select to authenticated using (public.is_site_admin());
    create policy "Admin delete responses" on public.survey_responses
      for delete to authenticated using (public.is_site_admin());
  end if;

  if to_regclass('public.article_ads') is not null then
    drop policy if exists "Admin write article_ads" on public.article_ads;
    create policy "Admin write article_ads" on public.article_ads
      for all to authenticated
      using (public.is_site_admin()) with check (public.is_site_admin());
  end if;

  if to_regclass('public.story_widget_config') is not null then
    drop policy if exists "Admin write story config" on public.story_widget_config;
    create policy "Admin write story config" on public.story_widget_config
      for all to authenticated
      using (public.is_site_admin()) with check (public.is_site_admin());
  end if;

  if to_regclass('public.story_submissions') is not null then
    drop policy if exists "Admin read story" on public.story_submissions;
    drop policy if exists "Admin delete story" on public.story_submissions;
    create policy "Admin read story" on public.story_submissions
      for select to authenticated using (public.is_site_admin());
    create policy "Admin delete story" on public.story_submissions
      for delete to authenticated using (public.is_site_admin());
  end if;

  if to_regclass('public.article_sessions') is not null then
    drop policy if exists "Admin read sessions" on public.article_sessions;
    create policy "Admin read sessions" on public.article_sessions
      for select to authenticated using (public.is_site_admin());
  end if;

  if to_regclass('public.article_events') is not null then
    drop policy if exists "Admin read article events" on public.article_events;
    create policy "Admin read article events" on public.article_events
      for select to authenticated using (public.is_site_admin());
  end if;

  if to_regclass('public.wrapped_entries') is not null then
    drop policy if exists "Admin read wrapped entries" on public.wrapped_entries;
    drop policy if exists "Admin delete wrapped entries" on public.wrapped_entries;
    create policy "Admin read wrapped entries" on public.wrapped_entries
      for select to authenticated using (public.is_site_admin());
    create policy "Admin delete wrapped entries" on public.wrapped_entries
      for delete to authenticated using (public.is_site_admin());
  end if;
end $$;

-- ── 2. Auto-admin only for Google sign-ins ──────────────────────────────────
create or replace function public.auto_assign_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
       new.raw_app_meta_data ->> 'provider' = 'google'
       or coalesce(new.raw_app_meta_data -> 'providers', '[]'::jsonb) ? 'google'
     )
     and (
       lower(new.email) in ('arpy@ph1.ca', 'brittany@ph1.ca', 'info@productimpactpod.com')
       or lower(new.email) like '%@ph1.ca'
       or lower(new.email) like '%@productimpactpod.com'
     ) then
    insert into public.user_roles (user_id, role)
    values (new.id, 'admin')
    on conflict do nothing;
  end if;
  return new;
end;
$$;

-- ── 4. Public settings allowlist without social_drafts ──────────────────────
drop policy if exists "Public read safe settings" on public.site_settings;
create policy "Public read safe settings" on public.site_settings
  for select to anon, authenticated
  using (key in (
    'homepage', 'seo', 'footer', 'nav_items', 'social_links', 'podcast',
    'site_name', 'site_tagline', 'site_config', 'custom_css', 'custom_head',
    'hero_prompts', 'display_ads', 'house_ad'
  ));

-- ── 5. Limits on anonymously writable tables (NOT VALID: existing rows are
--      left alone, new rows are checked) ────────────────────────────────────
do $$
begin
  if to_regclass('public.wrapped_entries') is not null
     and not exists (select 1 from pg_constraint where conname = 'wrapped_entries_limits') then
    alter table public.wrapped_entries add constraint wrapped_entries_limits check (
      char_length(first_name) between 1 and 100
      and char_length(email) between 3 and 254
      and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      and char_length(company) <= 200
      and char_length(city) <= 120
      and char_length(why_listen) <= 2000
    ) not valid;
  end if;

  if to_regclass('public.survey_responses') is not null
     and not exists (select 1 from pg_constraint where conname = 'survey_responses_limits') then
    alter table public.survey_responses add constraint survey_responses_limits check (
      (email is null or char_length(email) <= 254)
      and char_length(answers::text) <= 20000
    ) not valid;
  end if;
end $$;

do $$
begin
  if to_regclass('public.survey_responses') is not null
     and exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'survey_responses' and column_name = 'employer')
     and not exists (select 1 from pg_constraint where conname = 'survey_responses_employer_len') then
    alter table public.survey_responses add constraint survey_responses_employer_len
      check (employer is null or char_length(employer) <= 200) not valid;
  end if;
end $$;

-- ── 6. SECURITY DEFINER hygiene ─────────────────────────────────────────────
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.increment_view(uuid)',
    'public.increment_share(uuid)',
    'public.add_hearts(uuid, integer)',
    'public.record_read_pct(uuid, integer)',
    'public.increment_link_click(uuid)',
    'public.upsert_session(uuid, uuid, integer)',
    'public.increment_ad_click(uuid)',
    'public.publish_scheduled_articles()'
  ] loop
    if to_regprocedure(fn) is not null then
      execute format('alter function %s set search_path = public', fn);
    end if;
  end loop;
end $$;

-- Only the scheduled GitHub Action (service role) should publish.
do $$
begin
  if to_regprocedure('public.publish_scheduled_articles()') is not null then
    revoke execute on function public.publish_scheduled_articles() from anon, authenticated, public;
    grant execute on function public.publish_scheduled_articles() to service_role;
  end if;
end $$;

-- ── Audit (read-only): admin/editor roles held by non-Google accounts.
-- Run separately and review; these could only come from password sign-ups.
-- select u.email, r.role, u.raw_app_meta_data ->> 'provider' as provider, u.created_at
-- from public.user_roles r join auth.users u on u.id = r.user_id
-- where not (coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb) ? 'google');
