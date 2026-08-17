# Security design and review notes

## Controls

- Capability codes use 160 CSPRNG bits. Sessions use 256 bits. Separate HMAC-SHA-256 peppers domain-separate token, session, and rate-limit digests.
- Raw codes exist only in the creation response and redemption request; sessions exist only in the cookie. Neither is persisted or logged.
- Code redemption and NFC counter acceptance are `SECURITY DEFINER` functions with empty `search_path`, fully qualified objects, explicit grants, row locks, and transactional grant creation.
- Source revocation is evaluated on every authorization: revoked/expired token grants and disabled NFC tag grants stop working without waiting for session expiry.
- All private tables enable RLS and intentionally expose no anon/authenticated policies. The owner UI verifies Supabase Auth and an immutable UUID before the trusted server uses its service role.
- Inputs are validated with Zod or bounded route parsing. CV content is structured JSON rendered as text; PDF upload validates MIME, extension, size, and file signature.
- Protected responses are dynamic, private/no-store, and noindex. Downloads are streamed from private Storage.
- The public homepage is statically generated without a Supabase/private-data import.

## Headers

The proxy sets no-referrer, MIME-sniffing protection, frame blocking through CSP, restrictive permissions, COOP, and production HSTS. CSP permits only same-origin resources, denies objects/base abuse, and restricts forms/frames.

The production `script-src` currently includes `unsafe-inline` because Next.js static App Router pages emit inline bootstrap/RSC scripts. There are no arbitrary user-authored scripts or third-party scripts. Moving to nonce-based CSP would make public rendering dynamic; a future Next.js static CSP/SRI option should be evaluated when stable. This is a documented residual defense-in-depth gap, not an authorization control.

## Secret boundaries

Browser-safe: site URL, Supabase project URL, Supabase publishable key. Server-only: Supabase secret key, admin UUID, three peppers, NFC mock secret, both NFC AES keys. Supabase publishable credentials are not secrets; RLS remains mandatory.

Never log `FormData`, cookies, request URLs for `/nfc`, private response bodies, or environment values. Structured security logs contain only event/outcome, a bounded reason, and database IDs.

## Operational response

- Leaked application code: revoke it in `/admin/tokens`; create a replacement if needed.
- Stolen session: revoke the session row (or use logout for the current browser). Source revocation also invalidates derived access.
- Lost card: set its `enabled=false`; rotate/reprovision if recovered security is uncertain.
- Service-role leak: rotate Supabase server secret, inspect minimal audit/platform logs, revoke active sessions, and redeploy.
- NFC-key leak: disable the tag, rotate environment secrets, securely reprovision the physical tag with new diversified/separate keys, reset recorded counter only during controlled cutover, and redeploy.

## Review checklist

Run lint, typecheck, tests, and build; confirm public routes are marked static. Search `.next/static` and public RSC output for known private seed markers. Inspect `NEXT_PUBLIC_` variables, route cache headers, storage bucket visibility, RLS state, function grants, mock-mode production failure, and a real NFC replay before launch.
