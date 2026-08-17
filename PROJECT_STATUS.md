# Project status

Date: 2026-08-17

## Fully implemented

- Next.js 16.2.11 / React 19.2.8 strict TypeScript application with npm lockfile
- Static, Supabase-independent public profile, About architecture explanation, privacy template, imprint placeholder, sitemap, robots, manifest, and responsive light/dark design
- Client-isolated private contact reveal with server-side `contact:read`; scoped generated vCard with `contact:vcard`
- High-entropy manual codes, Crockford-style normalization, HMAC-SHA-256 digest-only persistence, persistent pseudonymous rate limiting, generic failure responses, POST exchange, and clean redirect
- Unified 256-bit opaque access session and independent token/NFC grants with live source revocation
- Protected structured CV, separate `cv:read`/`cv:download`, private server-streamed PDF, noindex/no-store locked states
- Supabase owner login restricted to immutable `ADMIN_USER_ID`; dashboard, token issue/revoke, private contact editing, validated JSON CV editing, private PDF replacement, and NFC enable/disable
- Versioned schema, deny-by-default RLS, private Storage bucket, race-safe token redemption, atomic NFC replay counter, narrow `SECURITY DEFINER` grants, and local placeholder seed
- Development-only mock NFC and production NTAG 424 DNA verifier for the exact encrypted-PICC/encrypted-file-data/CMAC profile documented in NXP AN12196 revision 2.0
- Security headers, separate server/browser clients, explicit origin checks, minimal structured logs, dependency automation, CI, documentation, and local Git repository initialization

## Verified locally

- `npm run lint` equivalent: passed with zero warnings
- `npm run typecheck` equivalent: passed
- `npm test`: 16/16 Vitest tests passed across token generation/normalization/digests, non-persistence, scopes, contact validation/vCard, structured CV, NXP session-key/table-5 vectors, malformed/invalid/unknown NFC data, and production mock rejection
- `npm run test:e2e`: 4/4 Chromium tests passed for homepage, unlock, locked CV, About page, production cache/index headers, and axe accessibility scans
- `npm run build`: passed; public/about/privacy/legal routes are static, protected/admin routes are dynamic, and Next reports the proxy as active
- Production HTTP inspection confirmed `Cache-Control: private, no-store`, `X-Robots-Tag`, CSP, no-referrer, HSTS, and Permissions Policy on protected content
- `.next/static` and public route artifacts were searched for private seed markers and server-secret variable names; none were found
- No populated application secret assignments were found in project files; documentation contains only explicit placeholder values

## Not tested here

- Supabase migrations and pgTAP database tests were not executed because no local Supabase CLI/Docker project or remote credentials were available. `supabase/tests/security.sql` covers RLS, raw-secret column absence, max redemptions, scope separation, expiry/revocation, NFC replay/newer counter, and tag disablement when a local stack is available.
- Supabase Auth login, service-role Data API operations, private Storage upload/download, and actual transaction contention need the local/production project.
- No physical NTAG 424 DNA was provisioned. Real card keys, raw NDEF offsets, `GetFileSettings`, iOS/Android tap behavior, concurrent replay, and contact import are unverified Phase B items.
- No GitHub repository, Supabase project, Vercel project, custom domain, or production deployment was created or modified.

## Credentials required

- Public Supabase project URL and publishable key
- Server-only Supabase `sb_secret_...` key
- Immutable Supabase Auth owner UUID
- Three independently generated 32+ byte secrets: token pepper, session pepper, rate-limit secret
- Development-only NFC mock secret, or production NTAG 424 AES-128 Meta Read and File Read keys plus seven-byte UID
- Final site origin and private Storage bucket/object names

## Personal content required

- Replace every `YOUR_*` public placeholder in `src/content/public-profile.ts`
- Complete legal owner/contact/retention fields in Privacy, Imprint, and `SECURITY.md`; obtain appropriate legal review
- Enter private contact and structured CV through `/admin`; upload a trusted PDF if downloads are desired
- Review the included MIT license and keep or replace it as appropriate

## Required Supabase work

1. Create/link a Free project and run `supabase db push`.
2. Run `supabase test db` locally and resolve any environment/version differences.
3. Confirm RLS and function grants; confirm `private-cv` is not public.
4. Disable signup/unused providers, configure exact redirect origins, create the sole owner, and set its UUID.
5. Do not apply `supabase/seed.sql` to production.

## Required Vercel work

1. Import the GitHub repository and configure every environment variable from `.env.example` at the correct scope.
2. Start NFC as `disabled`, connect HTTPS/custom domain, set the exact site URL, redeploy, and align Supabase redirect URLs.
3. Repeat the header, private-data, log-redaction, revocation, outage, and bundle-leak checks against production.

## Required NFC hardware work

Follow `docs/NFC_PROVISIONING.md`: choose final URL first, provision non-default separate keys, configure/read back exact NDEF/SDM offsets, add the UID row, deploy `ntag424` mode, test Android and iPhone, verify replay/concurrency rejection, confirm contact-only scope and vCard on both platforms, and document the result. Do not mark production NFC complete before this.

## Remaining risks

- Application codes and access sessions are bearer credentials; forwarding or endpoint compromise remains possible within lifetime.
- SDM counters prevent reuse after acceptance but cannot eliminate a captured-newest-message race; SDM is not browser challenge-response.
- Next.js static App Router bootstrap currently requires CSP `script-src 'unsafe-inline'`; no user/third-party scripts are included, but this weakens XSS defense in depth.
- A service-role or NFC AES key leak is high impact and requires immediate rotation/disablement.
- Vercel/platform request logs may capture the dynamic NFC query before application code runs; review platform logging/retention and never add URL logging.
- Free-tier Supabase sleep/outage makes protected features temporarily unavailable by design; the public profile remains static and available.
