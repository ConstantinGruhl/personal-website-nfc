# Personal Website with NFC

[![CI](https://github.com/ConstantinGruhl/personal-website-nfc/actions/workflows/ci.yml/badge.svg)](https://github.com/ConstantinGruhl/personal-website-nfc/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A customizable, self-hostable personal website with projects, links, contact sharing, optional NFC functionality, and an optional protected CV portal. Built with Next.js, Supabase, and Vercel.

The core website is statically generated and can be deployed without a database. Supabase powers the optional contact, CV, access-code, admin, and NFC modules. Enable only the parts that fit your website.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FConstantinGruhl%2Fpersonal-website-nfc)

> The Vercel button deploys the public website. Follow the Supabase setup below if you also want dynamic or protected features.

## What is included

### Core website

- Responsive personal profile with biography, links, location, and availability
- Project and portfolio cards
- About, privacy, and imprint pages
- Static rendering, metadata, structured data, and a web app manifest
- Accessible UI with Playwright and axe checks
- CI for linting, type checking, unit tests, build, and end-to-end tests

### Optional modules

- Contact details and downloadable vCard
- Structured CV and private PDF download
- Invitation codes for selected content
- Scoped sessions with expiry and revocation
- Owner-only admin area using Supabase Auth
- NFC contact flow with development mock mode
- NXP NTAG 424 DNA Secure Dynamic Messaging support
- Pseudonymous rate limiting and minimal security events

The optional modules use server-side checks, private Supabase Storage, deny-by-default Row Level Security, opaque HttpOnly sessions, and keyed digests for access codes. Physical tag provisioning and real iOS/Android NFC taps are a separate deployment phase and are not claimed as pre-tested by this template.

## Architecture

```text
Browser
  |-- public pages ------------> static Next.js content
  |-- optional access code ----> server action -> scoped session
  |-- optional NFC URL --------> verifier -> scoped session
  `-- protected request -------> Next.js server -> Supabase

GitHub Actions ----------------> tests and manual DB migrations
Vercel ------------------------> Next.js hosting and server functions
Supabase (optional) -----------> Postgres, Auth, private Storage
```

The public profile remains available when Supabase is not configured or temporarily unavailable. Private tables do not expose browser-readable policies; a server-only Supabase secret key is used only after application-level authorization.

## Quick start: public website only

Requirements: Node.js 22 or newer and npm.

```bash
git clone https://github.com/ConstantinGruhl/personal-website-nfc.git
cd personal-website-nfc
npm ci
cp .env.example .env.local
npm run dev
```

Set `NEXT_PUBLIC_SITE_URL=http://localhost:3000` in `.env.local`. The other variables may remain empty while you customize and preview the public website. Protected routes show a generic unavailable state until Supabase is configured.

Start by replacing the placeholders in [`src/content/public-profile.ts`](src/content/public-profile.ts), then update the metadata, favicon, privacy page, and imprint.

## Enable Supabase features

You need a Supabase project, the Supabase CLI, and a Vercel project or another Next.js-compatible host. A Docker-compatible runtime is needed only for the complete local Supabase stack.

### Local Supabase setup

```bash
npx supabase start
npx supabase db reset
npm run dev
```

Use the local values printed by `npx supabase status` in `.env.local`. Create an owner in Supabase Studio under Authentication, copy the immutable user UUID to `ADMIN_USER_ID`, and keep public signup disabled.

Generate independent values for `TOKEN_PEPPER`, `SESSION_PEPPER`, and `RATE_LIMIT_SECRET`. Never reuse a Supabase or NFC key as a pepper.

```bash
openssl rand -base64 48
```

On PowerShell:

```powershell
$names = 'TOKEN_PEPPER','SESSION_PEPPER','RATE_LIMIT_SECRET'
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
foreach ($name in $names) {
  $bytes = New-Object byte[] 48
  $rng.GetBytes($bytes)
  "$name=$([Convert]::ToBase64String($bytes))"
}
$rng.Dispose()
```

The local seed contains placeholders only. Never deploy seed data to production.

### Development NFC mock

Set `NFC_MODE=mock` and a 32+ character `NFC_MOCK_SECRET`, then use a monotonically increasing counter:

```text
http://localhost:3000/nfc?mock=YOUR_LOCAL_MOCK_SECRET&counter=1
```

Mock verification fails closed in production even if it is configured accidentally.

## Production deployment

### 1. Create and migrate Supabase

1. Create a Supabase project in the desired region.
2. In **Settings -> API Keys**, copy the project URL, `sb_publishable_...` key, and a dedicated `sb_secret_...` key.
3. Apply the migration without seed data:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Alternatively, configure the manual GitHub workflow:

- Repository secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`
- Repository variable: `SUPABASE_PROJECT_ID`
- Run **Actions -> Deploy Supabase Production -> Run workflow**

The migration workflow is manual by default so a newly cloned repository does not fail before secrets exist. After configuring the values, you may add a `push` path trigger for `supabase/migrations/**` to [`.github/workflows/deploy-supabase.yml`](.github/workflows/deploy-supabase.yml).

### 2. Create the owner

1. In Supabase, open **Authentication -> Users -> Add user**.
2. Create and confirm the owner account.
3. Copy its immutable UUID for `ADMIN_USER_ID`.
4. Disable public signup, anonymous login, and unused providers.

### 3. Deploy to Vercel

Import the repository as a Next.js project and configure the variables for the modules you enable.

| Variable | Source | Required for |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Final HTTPS origin | All deployments |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Supabase modules |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` | Supabase Auth |
| `SUPABASE_SECRET_KEY` | Dedicated `sb_secret_...` key | Protected server data |
| `ADMIN_USER_ID` | Supabase Auth user UUID | Admin area |
| `TOKEN_PEPPER` | Independent random secret | Access codes and NFC |
| `SESSION_PEPPER` | Independent random secret | Protected sessions |
| `RATE_LIMIT_SECRET` | Independent random secret | Rate limiting |
| `NFC_MODE` | `disabled` or `ntag424` | NFC flow |
| `CV_STORAGE_BUCKET` | Usually `private-cv` | CV PDF |
| `CV_STORAGE_OBJECT` | Usually `cv.pdf` | CV PDF |

Start with `NFC_MODE=disabled`. Do not configure `NFC_MOCK_SECRET` in production. Add NTAG AES keys only after following the provisioning guide and testing the physical tag.

Environment changes apply only to new Vercel deployments, so redeploy after saving them.

### 4. Connect a domain

Add the apex and `www` hostnames under **Vercel -> Project -> Settings -> Domains** and copy the exact DNS records Vercel displays into your DNS provider. Typical external-DNS records are:

| Type | Name | Value |
| --- | --- | --- |
| `A` | `@` | `76.76.21.21` |
| `CNAME` | `www` | `cname.vercel-dns-0.com` |

When using Cloudflare DNS, start with **DNS only** while Vercel verifies the domain and provisions TLS. Preserve unrelated MX and TXT records. Finally, set the Supabase Auth Site URL to the exact production origin and add only the redirect URLs you intentionally support.

## Personalization checklist

- Replace all placeholders in [`src/content/public-profile.ts`](src/content/public-profile.ts).
- Replace the favicon and public metadata.
- Adjust or remove optional modules that you do not plan to use.
- Complete [`src/app/privacy/page.tsx`](src/app/privacy/page.tsx) for your actual data processing, region, retention, and jurisdiction.
- Complete [`src/app/imprint/page.tsx`](src/app/imprint/page.tsx) if an imprint or equivalent disclosure is required.
- Configure a private vulnerability-reporting channel in [`SECURITY.md`](SECURITY.md).
- Enter private contact and CV data only through `/admin` after migrations are applied.
- Upload the CV PDF through `/admin/cv`; never commit it or place it in `public/`.
- Review all text and legal disclosures before publishing.

Search for unfinished placeholders before deployment:

```bash
git grep -nE 'YOUR_|TO BE COMPLETED|COMPLETE BEFORE'
```

## Commands

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npx supabase test db
npm run test:e2e:install
npm run test:e2e
npm run build
npm run nfc:offsets -- --url https://example.com/nfc
```

Lint, typecheck, unit tests, and the production build do not require production credentials.

## Security notes

- Never commit `.env.local`, API secrets, database passwords, tokens, NFC captures, or private PDFs.
- Supabase publishable keys are public identifiers; Supabase secret keys bypass RLS and must remain server-only.
- Keep production secrets out of Vercel Preview environments unless every contributor and branch is trusted.
- Rotate any exposed secret. Removing it from the latest commit is not sufficient.
- Keep Next.js and other dependencies current and review security advisories.
- Read the [threat model](docs/THREAT_MODEL.md) and [security design](docs/SECURITY.md) before changing authorization behavior.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Deployment runbook](docs/DEPLOYMENT.md)
- [Threat model](docs/THREAT_MODEL.md)
- [Security design](docs/SECURITY.md)
- [NTAG 424 provisioning](docs/NFC_PROVISIONING.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Current implementation status](PROJECT_STATUS.md)

## License

MIT. See [LICENSE](LICENSE).
