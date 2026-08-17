# Threat model

Scope: personal, low-volume deployment using GitHub, Vercel, Supabase, and one or a few NTAG 424 DNA tags. Attackers may browse freely, submit requests concurrently, obtain a forwarded code or captured NFC URL, inspect public bundles, and attempt ordinary web attacks. Compromise of the owner’s endpoint or hosting control plane is only partially mitigable by the application.

| # | Threat and impact | Mitigation | Residual risk |
|---|---|---|---|
| 1 | Guess an application code; disclose CV/contact scopes. | At least 160 random bits, unambiguous encoding, HMAC lookup, generic errors, persistent keyed rate limit. | Endpoint availability can be attacked; weak owner handling can disclose a real code. |
| 2 | Forward a valid application code; unintended recipient gains its scopes. | Labels, expiry, redemption limits, narrow scopes, revocation, audit timestamp. | Capability codes are bearer credentials. The recipient can forward them before expiry. |
| 3 | Database dump leaks digests and private data. | Raw codes/sessions absent; separate high-entropy HMAC peppers remain only in server secrets; RLS and private storage. | Contact/CV rows are plaintext to the trusted database. A dump plus server pepper enables active-session/code correlation. |
| 4 | Copy a dynamic NFC URL; obtain contact later. | Short NFC grant, authenticated counter, atomic strictly increasing replay state, clean redirect. | A captured newest value may win a race before the legitimate tap reaches the server. SDM is not challenge-response. |
| 5 | Replay an NFC message repeatedly. | Per-tag 24-bit counter stored server-side; row lock and `counter > last_accepted_counter`. | Counter reset/reprovisioning needs an intentional admin state reset; out-of-order legitimate requests are rejected. |
| 6 | Clone a static tag. | Production does not accept a static identifier/secret URL; AES-authenticated SDM required. | Leaked AES keys allow convincing clones. Physical relay/race attacks remain possible. |
| 7 | IDOR by changing tag/token/source identifiers. | The browser never supplies source IDs/scopes; server derives them from verified digest/SDM data; central scope RPC. | A service-role bug or compromised server bypasses RLS. |
| 8 | Steal a session cookie; reuse granted access. | 256-bit opaque secret, digest-only storage, HttpOnly, Secure in production, SameSite=Lax, Path=/, no Domain, expiry/revocation. | Malware, browser compromise, or same-device access can still use the cookie until revocation/expiry. |
| 9 | XSS steals or exercises access. | React escaping, structured CV schema, no raw HTML/Markdown, CSP, no third-party scripts; HttpOnly prevents direct cookie reads. | `script-src 'unsafe-inline'` is currently needed for static Next.js bootstrap, weakening CSP; XSS could issue same-origin requests even without reading the cookie. |
| 10 | CSRF mutates admin data. | SameSite cookies, Server Actions/POST, Next origin checks, explicit Origin/Host comparison, owner UUID verification. | A same-origin XSS can act with the owner session. |
| 11 | Private data is bundled into client JavaScript/RSC. | Public page imports only typed public config. Private loaders are `server-only`; contact is a separately authorized API. CI/build-output search. | Future developer imports can regress this invariant; maintain review/tests. |
| 12 | Private CV is indexed. | Server authorization before fetch, noindex metadata/header, robots exclusion, sitemap omission, clean URLs. | A recipient can republish content. Search directives do not control copies. |
| 13 | CDN serves one visitor’s private response to another. | Dynamic protected routes; `private, no-store`, `Pragma: no-cache`; no signed public Storage URL. | Misconfigured downstream proxies outside the application could ignore directives. |
| 14 | Supabase secret key leaks; full private DB access. | Server-only env, isolated module, no public prefix, no client import, deployment secret stores, secret scanning, and a rotation runbook. | The server key bypasses RLS by design; compromise is high impact and requires immediate rotation. |
| 15 | NTAG AES key leaks; attackers forge taps. | Server env only, distinct keys, no database/document/log exposure, rotation and tag disable procedure. | Symmetric key compromise is decisive until keys/tag are reprovisioned. |
| 16 | Malicious/malformed CV content triggers XSS or resource abuse. | Strict Zod shape/length limits, plain React text rendering, no raw HTML, JSON size cap, PDF MIME/extension/size/signature checks. | PDF parsers on recipient devices handle the downloaded file; owner must upload trusted PDFs. |
| 17 | Brute-force/flood access form; cost/availability impact. | High entropy is primary defense; per-day keyed IP-derived key, five failures/ten minutes default, cooldown and expiry, no global lockout. | Distributed traffic can bypass a per-source limiter and consume free-tier resources. Platform WAF may be needed under active attack. |
| 18 | Lost NFC card grants private contact. | Admin can disable tag; live source status invalidates all derived grants; grants are short. | Previously revealed contact details cannot be “unseen”; an attacker can tap before disablement. |

## Additional assumptions

- HTTPS terminates correctly at Vercel and environment variables are configured only in intended projects.
- The owner uses strong Supabase credentials and appropriate MFA when available.
- The physical card is provisioned against the exact documented profile and verified on real devices before production use.
- Audit data is deliberately minimal and is not a substitute for a full SIEM.
