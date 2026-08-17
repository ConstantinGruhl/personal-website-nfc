# Implementation plan

Status: implementation baseline for a low-traffic personal deployment. Last reviewed 2026-08-17.

## Architecture

- Next.js 16 App Router on Vercel. Public routes are static Server Components backed only by `src/content/public-profile.ts`.
- Protected routes are dynamic, server-rendered, and explicitly `private, no-store` through route headers and response APIs.
- Supabase PostgreSQL, Auth, and a private Storage bucket are the only persistent services. The browser never receives the service-role credential.
- A repository boundary keeps database calls out of presentation code. A server-only service-role client handles visitor capability operations; an SSR client handles only owner authentication.
- Manual codes and NFC verification create grants on the same opaque access session. Routes call one `requireCapability` primitive.

## Threat model

The detailed analysis is in `docs/THREAT_MODEL.md`. Principal risks are token disclosure/forwarding, NFC replay or key loss, session theft, confused-deputy scope bugs, cache leakage, client-bundle leakage, admin CSRF, XSS, and compromised server credentials. Controls favor least privilege, keyed digests, short grants, atomic database functions, strict headers, input validation, RLS, origin checks, and fail-closed behavior.

## Database schema

Versioned migrations create `private_contact`, `capability_tokens`, `access_sessions`, `session_grants`, `nfc_tags`, `cv_documents`, `audit_events`, and `rate_limits`. All tables enable RLS with no visitor policies. Sensitive state transitions use narrowly callable `SECURITY DEFINER` functions with an empty search path, explicit schema qualification, row locks, and revoked-source checks.

Raw access codes, raw session cookies, AES keys, IP addresses, phone numbers in logs, and CV bodies in logs are forbidden. HMAC-SHA-256 digests use separate server-side peppers.

## Authentication flows

- Owner: Supabase email/password sign-in with PKCE-compatible SSR cookies. Server pages verify claims/user identity and compare immutable `ADMIN_USER_ID`. Public signup must be disabled in Supabase.
- Visitor code: `POST /unlock` normalizes and validates a high-entropy code, applies a pseudonymous persistent rate limit, HMACs it, calls the atomic redemption RPC, issues/updates a session, and redirects to a clean `/cv` URL.
- Logout: `POST /api/access/logout` revokes the current session and expires `__Host-access`.

## NFC flow

`GET /nfc` accepts only the configured SDM fields. `NfcVerifier` isolates verification. Mock mode accepts a development-only secret and is unreachable when `NODE_ENV=production`. Production mode is tied to one documented NTAG 424 DNA SDM profile, validates message shape, authenticates before lookup/grant, and atomically advances the read counter. Success grants only `contact:read` and `contact:vcard`, then redirects to `/` without query parameters.

Production compatibility remains conditional on provisioning a physical card exactly as documented and confirming the NXP vectors/hardware behavior; this is not treated as completed by software tests alone.

## Application-token flow

The owner generates at least 160 random bits encoded with an unambiguous Crockford-style alphabet. The raw code is returned once. Only a display fragment, HMAC digest, metadata, and scopes persist. Scopes are chosen from a server-side allowlist. A transaction enforces expiry, revocation, and maximum redemption count under concurrency. Revocation immediately invalidates derived grants.

## Session model

The browser holds a 256-bit opaque secret in `__Host-access`; PostgreSQL holds its keyed digest. Sessions contain independent grants with source type, source ID, scopes, expiry, and revocation. Authorization checks session expiry/revocation and live source state, so revoking a token or disabling a tag invalidates its grants. Production cookies are Secure, HttpOnly, SameSite=Lax, Path=/, without Domain.

## Routes

- Static public: `/`, `/about`, `/privacy`, `/imprint`, sitemap, robots, manifest.
- Protected/dynamic: `/unlock`, `/cv`, `/admin` and admin subviews.
- Visitor APIs: `/nfc`, `/api/access/logout`, `/api/contact/vcard`, `/api/cv/pdf`.
- Owner mutations: authenticated Server Actions for token, contact, CV, PDF, and NFC administration.

## Caching strategy

Public pages are statically generated and contain no private imports or Supabase access. Protected pages opt into dynamic rendering. Middleware and protected responses set `Cache-Control: private, no-store`; protected pages and downloads also receive `X-Robots-Tag: noindex, nofollow, noarchive`. No authenticated response may enter a shared Vercel cache.

## Security controls

- Zod validation at every request boundary; parameterized Supabase calls; generic visitor errors.
- Central capability checks, source revocation, least-privilege grants, safe cookie flags, origin verification for mutations, and POST-only secret exchange.
- Strict CSP, `frame-ancestors 'none'`, no-referrer, HSTS in production, MIME sniffing protection, limited permissions policy, and no third-party scripts.
- Minimal structured audit events store identifiers and outcome categories, never credentials or protected content.
- Rate-limit keys are daily HMACs of coarse request context/IP, automatically expire, and are defense-in-depth rather than global lockout.

## Accessibility

Semantic landmarks and headings, visible focus, generous touch targets, label-associated single-field code entry, live validation status, sufficient contrast, responsive type, reduced-motion handling, and axe-backed browser checks target WCAG 2.2 AA.

## Testing

- Vitest: crypto/token format, normalization/digests, session and scope rules, vCard, schemas, mock/production NFC separation, CMAC vectors, and security invariants.
- Database integration SQL documents and exercises race-safe RPC behavior with local Supabase.
- Playwright + axe: public page, unlock, locked/authorized CV using an explicit test-only harness, About page, response headers, and absence of protected markers.
- CI: clean npm install, lint, typecheck, unit tests, and production build without production credentials; E2E can run with mock configuration.

## Deployment

Fork or clone the template, apply migrations to a Supabase project, disable signup and create the owner, keep the CV bucket private, configure Vercel server/browser variables, deploy over HTTPS, then complete the documented NFC Phase B. Exact steps and verification checks are in `docs/DEPLOYMENT.md`.
