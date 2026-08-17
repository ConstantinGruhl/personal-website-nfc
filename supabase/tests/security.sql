begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

select ok((select relrowsecurity from pg_class where oid = 'public.private_contact'::regclass), 'private_contact has RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.capability_tokens'::regclass), 'capability_tokens has RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.access_sessions'::regclass), 'access_sessions has RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.session_grants'::regclass), 'session_grants has RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.nfc_tags'::regclass), 'nfc_tags has RLS');
select ok(not exists(select 1 from information_schema.columns where table_schema='public' and table_name='capability_tokens' and column_name in ('raw_token','token')), 'raw token column does not exist');
select ok(not exists(select 1 from information_schema.columns where table_schema='public' and table_name='access_sessions' and column_name in ('secret','raw_secret')), 'raw session secret column does not exist');

insert into public.access_sessions (id, secret_digest, expires_at)
values ('10000000-0000-0000-0000-000000000001', repeat('a',64), now() + interval '1 day');
insert into public.capability_tokens (id, digest, display_prefix, label, scopes, expires_at, max_redemptions)
values ('20000000-0000-0000-0000-000000000001', repeat('b',64), 'CV-TEST…TEST', 'test', array['cv:read'], now() + interval '1 day', 1);

select ok((select redeemed from public.redeem_capability_token(repeat('b',64), '10000000-0000-0000-0000-000000000001')), 'valid token redeems');
select is((select redemption_count from public.capability_tokens where id='20000000-0000-0000-0000-000000000001'), 1, 'redemption increments once');
select ok(not (select redeemed from public.redeem_capability_token(repeat('b',64), '10000000-0000-0000-0000-000000000001')), 'max redemption is enforced');
select ok((select authorized from public.authorize_access_session(repeat('a',64), 'cv:read')), 'correct scope authorizes');
select ok(not (select authorized from public.authorize_access_session(repeat('a',64), 'contact:read')), 'CV scope does not grant contact');
update public.capability_tokens set revoked_at=now() where id='20000000-0000-0000-0000-000000000001';
select ok(not (select authorized from public.authorize_access_session(repeat('a',64), 'cv:read')), 'revoked source invalidates grant');

insert into public.access_sessions (id, secret_digest, expires_at)
values ('10000000-0000-0000-0000-000000000002', repeat('c',64), now() + interval '1 day');
insert into public.nfc_tags (id, display_name, tag_identifier, enabled)
values ('30000000-0000-0000-0000-000000000001', 'test tag', '04AABBCCDDEEFF', true);
select ok((select accepted from public.accept_nfc_tap('04AABBCCDDEEFF', 1, '10000000-0000-0000-0000-000000000002', now()+interval '15 minutes')), 'new NFC counter is accepted');
select ok(not (select accepted from public.accept_nfc_tap('04AABBCCDDEEFF', 1, '10000000-0000-0000-0000-000000000002', now()+interval '15 minutes')), 'replayed NFC counter is rejected');
select ok((select accepted from public.accept_nfc_tap('04AABBCCDDEEFF', 2, '10000000-0000-0000-0000-000000000002', now()+interval '15 minutes')), 'newer NFC counter is accepted');
select ok((select authorized from public.authorize_access_session(repeat('c',64), 'contact:read')), 'NFC grants contact read');
select ok(not (select authorized from public.authorize_access_session(repeat('c',64), 'cv:read')), 'NFC does not grant CV read');
update public.nfc_tags set enabled=false where id='30000000-0000-0000-0000-000000000001';
select ok(not (select authorized from public.authorize_access_session(repeat('c',64), 'contact:read')), 'disabled NFC source invalidates grant');

update public.access_sessions set expires_at=now()-interval '1 second' where id='10000000-0000-0000-0000-000000000002';
select ok(not (select authorized from public.authorize_access_session(repeat('c',64), 'contact:read')), 'expired session is denied');

select * from finish();
rollback;
