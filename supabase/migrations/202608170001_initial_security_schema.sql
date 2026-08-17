begin;

create extension if not exists pgcrypto with schema extensions;

create table public.private_contact (
  id uuid primary key default extensions.gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 1 and 120),
  phone text check (phone is null or char_length(phone) <= 40),
  email text check (email is null or char_length(email) <= 254),
  location text check (location is null or char_length(location) <= 160),
  signal_uri text check (signal_uri is null or char_length(signal_uri) <= 500),
  whatsapp_uri text check (whatsapp_uri is null or char_length(whatsapp_uri) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index private_contact_singleton on public.private_contact ((true));

create table public.capability_tokens (
  id uuid primary key default extensions.gen_random_uuid(),
  digest text not null unique check (digest ~ '^[0-9a-f]{64}$'),
  display_prefix text not null check (char_length(display_prefix) between 5 and 24),
  label text not null check (char_length(label) between 1 and 120),
  notes text check (notes is null or char_length(notes) <= 1000),
  scopes text[] not null check (cardinality(scopes) between 1 and 16),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  max_redemptions integer check (max_redemptions is null or max_redemptions > 0),
  redemption_count integer not null default 0 check (redemption_count >= 0),
  last_used_at timestamptz,
  revoked_at timestamptz,
  constraint capability_token_known_scopes check (scopes <@ array['contact:read','contact:vcard','cv:read','cv:download']::text[])
);

create index capability_tokens_active_idx on public.capability_tokens (expires_at) where revoked_at is null;

create table public.access_sessions (
  id uuid primary key default extensions.gen_random_uuid(),
  secret_digest text not null unique check (secret_digest ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);

create index access_sessions_active_idx on public.access_sessions (expires_at) where revoked_at is null;

create table public.nfc_tags (
  id uuid primary key default extensions.gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 1 and 120),
  tag_identifier text not null unique check (char_length(tag_identifier) between 7 and 80),
  enabled boolean not null default true,
  last_accepted_counter integer check (last_accepted_counter is null or last_accepted_counter between 0 and 16777215),
  last_tapped_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.session_grants (
  id uuid primary key default extensions.gen_random_uuid(),
  session_id uuid not null references public.access_sessions(id) on delete cascade,
  source_type text not null check (source_type in ('capability_token','nfc')),
  source_id uuid not null,
  scopes text[] not null check (cardinality(scopes) between 1 and 16),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  constraint session_grant_known_scopes check (scopes <@ array['contact:read','contact:vcard','cv:read','cv:download']::text[]),
  unique (session_id, source_type, source_id)
);

create index session_grants_session_idx on public.session_grants (session_id, expires_at) where revoked_at is null;

create table public.cv_documents (
  id uuid primary key default extensions.gen_random_uuid(),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index cv_documents_current_singleton on public.cv_documents ((true)) where is_current;

create table public.audit_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type ~ '^[a-z0-9:_-]{1,80}$'),
  outcome text not null check (outcome in ('success','rejected','error')),
  subject_type text check (subject_type is null or char_length(subject_type) <= 40),
  subject_id uuid,
  detail jsonb not null default '{}'::jsonb check (jsonb_typeof(detail) = 'object'),
  created_at timestamptz not null default now()
);

create index audit_events_recent_idx on public.audit_events (created_at desc);

create table public.rate_limits (
  abuse_key text primary key check (abuse_key ~ '^[0-9a-f]{40}$'),
  window_started_at timestamptz not null,
  failure_count integer not null check (failure_count >= 0),
  cooldown_until timestamptz,
  expires_at timestamptz not null
);

alter table public.private_contact enable row level security;
alter table public.capability_tokens enable row level security;
alter table public.access_sessions enable row level security;
alter table public.session_grants enable row level security;
alter table public.nfc_tags enable row level security;
alter table public.cv_documents enable row level security;
alter table public.audit_events enable row level security;
alter table public.rate_limits enable row level security;

-- No policies are intentionally created. anon/authenticated are denied; the
-- server-side service role bypasses RLS only after application authorization.
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

create or replace function public.authorize_access_session(p_secret_digest text, p_scope text)
returns table (authorized boolean, session_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from public.access_sessions s
      join public.session_grants g on g.session_id = s.id
      where s.secret_digest = p_secret_digest
        and s.revoked_at is null and s.expires_at > statement_timestamp()
        and g.revoked_at is null and g.expires_at > statement_timestamp()
        and p_scope = any(g.scopes)
        and (
          (g.source_type = 'capability_token' and exists (
            select 1 from public.capability_tokens t
            where t.id = g.source_id and t.revoked_at is null and t.expires_at > statement_timestamp()
          ))
          or
          (g.source_type = 'nfc' and exists (
            select 1 from public.nfc_tags n where n.id = g.source_id and n.enabled
          ))
        )
    ) as authorized,
    (select s.id from public.access_sessions s where s.secret_digest = p_secret_digest and s.revoked_at is null and s.expires_at > statement_timestamp() limit 1) as session_id;
$$;

create or replace function public.redeem_capability_token(p_token_digest text, p_session_id uuid)
returns table (redeemed boolean, token_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token public.capability_tokens%rowtype;
  v_session public.access_sessions%rowtype;
begin
  select * into v_session from public.access_sessions where id = p_session_id for update;
  if not found or v_session.revoked_at is not null or v_session.expires_at <= statement_timestamp() then
    return query select false, null::uuid; return;
  end if;

  select * into v_token from public.capability_tokens where digest = p_token_digest for update;
  if not found or v_token.revoked_at is not null or v_token.expires_at <= statement_timestamp()
     or (v_token.max_redemptions is not null and v_token.redemption_count >= v_token.max_redemptions) then
    return query select false, null::uuid; return;
  end if;

  update public.capability_tokens
  set redemption_count = redemption_count + 1, last_used_at = statement_timestamp()
  where id = v_token.id;

  insert into public.session_grants (session_id, source_type, source_id, scopes, expires_at)
  values (v_session.id, 'capability_token', v_token.id, v_token.scopes, least(v_token.expires_at, v_session.expires_at))
  on conflict (session_id, source_type, source_id) do update
  set scopes = excluded.scopes, expires_at = excluded.expires_at, revoked_at = null;

  insert into public.audit_events (event_type, outcome, subject_type, subject_id)
  values ('token_redeemed', 'success', 'capability_token', v_token.id);
  return query select true, v_token.id;
end;
$$;

create or replace function public.accept_nfc_tap(p_tag_identifier text, p_counter integer, p_session_id uuid, p_grant_expires_at timestamptz)
returns table (accepted boolean, tag_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tag public.nfc_tags%rowtype;
  v_session public.access_sessions%rowtype;
begin
  select * into v_session from public.access_sessions where id = p_session_id for update;
  if not found or v_session.revoked_at is not null or v_session.expires_at <= statement_timestamp() then
    return query select false, null::uuid; return;
  end if;
  select * into v_tag from public.nfc_tags where tag_identifier = p_tag_identifier for update;
  if not found or not v_tag.enabled or p_counter < 0 or p_counter > 16777215
     or (v_tag.last_accepted_counter is not null and p_counter <= v_tag.last_accepted_counter) then
    return query select false, null::uuid; return;
  end if;

  update public.nfc_tags set last_accepted_counter = p_counter, last_tapped_at = statement_timestamp(), updated_at = statement_timestamp() where id = v_tag.id;
  insert into public.session_grants (session_id, source_type, source_id, scopes, expires_at)
  values (v_session.id, 'nfc', v_tag.id, array['contact:read','contact:vcard']::text[], least(p_grant_expires_at, v_session.expires_at))
  on conflict (session_id, source_type, source_id) do update
  set scopes = excluded.scopes, expires_at = excluded.expires_at, revoked_at = null;
  insert into public.audit_events (event_type, outcome, subject_type, subject_id, detail)
  values ('nfc_verified', 'success', 'nfc_tag', v_tag.id, jsonb_build_object('counter', p_counter));
  return query select true, v_tag.id;
end;
$$;

create or replace function public.is_rate_limited(p_abuse_key text, p_max_failures integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select cooldown_until > statement_timestamp() or (failure_count >= p_max_failures and expires_at > statement_timestamp()) from public.rate_limits where abuse_key = p_abuse_key), false);
$$;

create or replace function public.record_rate_limit_failure(p_abuse_key text, p_window_seconds integer, p_max_failures integer, p_cooldown_seconds integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.rate_limits%rowtype;
  v_failures integer;
begin
  select * into v_row from public.rate_limits where abuse_key = p_abuse_key for update;
  if not found or v_row.expires_at <= statement_timestamp() then
    insert into public.rate_limits (abuse_key, window_started_at, failure_count, expires_at)
    values (p_abuse_key, statement_timestamp(), 1, statement_timestamp() + make_interval(secs => p_window_seconds))
    on conflict (abuse_key) do update set window_started_at = excluded.window_started_at, failure_count = 1, cooldown_until = null, expires_at = excluded.expires_at;
    return;
  end if;
  v_failures := v_row.failure_count + 1;
  update public.rate_limits set failure_count = v_failures,
    cooldown_until = case when v_failures >= p_max_failures then statement_timestamp() + make_interval(secs => p_cooldown_seconds) else cooldown_until end,
    expires_at = greatest(expires_at, case when v_failures >= p_max_failures then statement_timestamp() + make_interval(secs => p_cooldown_seconds) else expires_at end)
  where abuse_key = p_abuse_key;
end;
$$;

revoke all on function public.authorize_access_session(text, text) from public, anon, authenticated;
revoke all on function public.redeem_capability_token(text, uuid) from public, anon, authenticated;
revoke all on function public.accept_nfc_tap(text, integer, uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.is_rate_limited(text, integer) from public, anon, authenticated;
revoke all on function public.record_rate_limit_failure(text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.authorize_access_session(text, text) to service_role;
grant execute on function public.redeem_capability_token(text, uuid) to service_role;
grant execute on function public.accept_nfc_tap(text, integer, uuid, timestamptz) to service_role;
grant execute on function public.is_rate_limited(text, integer) to service_role;
grant execute on function public.record_rate_limit_failure(text, integer, integer, integer) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('private-cv', 'private-cv', false, 10485760, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

commit;
