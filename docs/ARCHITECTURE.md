# Architecture

## Design invariants

The public identity layer is local, typed, static content. It cannot import the private-data repository module or a Supabase client. Contact data and CV data remain in Supabase and are returned only after the server validates the current access-session digest and requested capability. Owner authentication is separate and never grants visitor capabilities.

Trust boundaries are the browser, Vercel/Next.js server runtime, Supabase private services, the owner’s authenticated browser, and the physical NFC tag. GitHub holds source but no runtime credentials.

## Public request

```mermaid
flowchart LR
  B["Public browser"] --> V["Vercel edge / Next.js"]
  V --> S["Static Server Component"]
  S --> C["Typed public-profile.ts"]
  S -. "no runtime dependency" .-x P["Supabase"]
```

The page can make a separate, no-store contact request from a small client island. A missing grant returns 401; unavailable Supabase changes only that private panel, not the public document.

## Application-code authentication

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js server
  participant D as Supabase PostgreSQL
  B->>N: POST /unlock (raw code)
  N->>N: Normalize + HMAC with TOKEN_PEPPER
  N->>D: Persistent rate-limit check
  N->>D: redeem_capability_token(digest, session_id)
  D->>D: Lock token row; validate; increment; upsert grant
  D-->>N: token ID only
  N-->>B: HttpOnly session cookie + 303 /cv
  B->>N: GET /cv (clean URL)
  N->>D: authorize_access_session(session digest, cv:read)
  D-->>N: Authorized after live source check
  N->>D: Fetch structured CV
  N-->>B: Private, no-store HTML
```

The raw token is never a query parameter, log field, database field, or retrievable admin value.

## NFC authentication

```mermaid
sequenceDiagram
  participant T as NTAG 424 DNA
  participant B as Phone browser
  participant N as Next.js NFC verifier
  participant D as Supabase PostgreSQL
  T-->>B: Dynamic NDEF URL (encrypted PICC, enc, CMAC)
  B->>N: GET /nfc with SDM fields
  N->>N: Decrypt PICC, derive key, verify truncated AES-CMAC
  N->>D: accept_nfc_tap(tag ID, counter, session)
  D->>D: Lock tag; require enabled and counter > last
  D->>D: Grant contact:read + contact:vcard for 15 min
  D-->>N: Accepted
  N-->>B: 303 / (query removed)
  B->>N: GET /api/contact with HttpOnly session
  N->>D: Generic capability check + private contact
  N-->>B: Private, no-store JSON
```

Cryptographic verification precedes tag lookup/grant. Possession of a tag identifier alone is insufficient. Replay state advances atomically.

## Private PDF

```mermaid
flowchart LR
  B["Authorized browser"] --> A["GET /api/cv/pdf"]
  A --> C["requireCapability(cv:download)"]
  C -->|"allowed"| S["Server-only service client"]
  S --> P["Private Supabase Storage bucket"]
  P --> A
  A -->|"PDF stream; private, no-store"| B
```

There is no public Storage URL and no `.vcf` or PDF under `public/`.

## Data and authorization boundaries

- `public-profile.ts`: intentionally indexable content only.
- `@supabase/ssr`: owner Auth cookie lifecycle only.
- service-role client: isolated by `server-only`; used after owner/capability checks and for narrow authentication RPCs.
- `requireCapability(scope)`: resolves an opaque cookie to a digest, calls one database authorization function, and verifies live token/tag source status.
- database RLS: every private application table has RLS enabled and no anon/authenticated policies. Direct Data API access is denied.
- admin mutations: immutable user UUID check, Server Action POST, framework origin enforcement plus explicit same-origin validation, Zod validation.

## Caching and indexing

`/`, `/about`, `/privacy`, and the legal placeholder are static. `/cv`, `/unlock`, `/nfc`, `/admin`, and all APIs are dynamic. Proxy and route responses apply `private, no-store`; protected resources receive `X-Robots-Tag: noindex, nofollow, noarchive`. Protected paths are omitted from the sitemap. These controls are defense in depth; authorization never relies on robots directives.
