# Durable project conventions

- Public routes must remain statically renderable and must never import Supabase, private repositories, environment secrets, private contact data, or CV data.
- All capability authorization is server-side through `requireCapability`; UI visibility is never an authorization decision.
- Raw capability codes and raw access-session secrets are shown/held only at the exchange boundary. Persist only HMAC-SHA-256 digests made with separate peppers.
- Never place tokens, session secrets, AES keys, private profile data, or CV data in URLs, logs, public metadata, client bundles, fixtures, or committed configuration.
- Production NFC defaults to fail closed. Mock NFC is development/test only. Do not claim hardware compatibility until the physical Phase B checklist is complete.
- Keep the Supabase service-role client in `server-only` modules. Browser code may use only the publishable key and currently does not query private data directly.
- Every private response is `Cache-Control: private, no-store`; protected pages are dynamic and noindex.
- All private tables use RLS deny-by-default. Sensitive state transitions live in versioned, race-safe PostgreSQL functions.
- Admin mutations require verified Supabase owner identity, `ADMIN_USER_ID`, POST/Server Actions, origin checks, and Zod validation.
- Use Server Components by default and client components only for browser interaction.
- Use obvious public placeholders from `src/content/public-profile.ts`. Do not invent plausible personal information.

## Commands

`npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`, `npm run nfc:offsets -- --url https://example.com/nfc`.

## Architecture constraints

Vercel hosts Next.js; Supabase Free supplies private PostgreSQL/Auth/Storage; no additional hosted dependency. The public profile remains useful during Supabase downtime. Visitor access uses one opaque session with independent grants from `capability_token` or `nfc` sources.
