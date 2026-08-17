# Deployment: GitHub → Supabase → Vercel

Account, DNS, and secret configuration is completed manually. GitHub Actions verifies every push and pull request. A separate manual production workflow applies pending Supabase migrations after its repository secrets are configured; Vercel deploys `main` through its Git integration.

## 1. Preflight

1. Replace public placeholders in `src/content/public-profile.ts`.
2. Complete `/privacy`, `/imprint`, `SECURITY.md`, and the license decision.
3. Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and preferably `npm run test:e2e`.
4. Confirm `git grep -nE '(SERVICE_ROLE|TOKEN_PEPPER|SESSION_PEPPER|NFC_SDM_).*='` shows only placeholder/config names, not values.
5. A public repository is supported; confirm that it contains no credentials, personal documents, or production exports.

## 2. GitHub

1. Fork or clone this repository, or create a new repository without generating replacement starter files.
2. Initialize/commit locally if needed, add the remote, and push the main branch.
3. Verify `.env.local`, Supabase temp state, test artifacts, and PDFs are ignored and absent from history.
4. Enable secret scanning/dependency alerts where available, Dependabot, branch protection, and required `CI` checks.
5. Limit repository/admin access and enable strong account authentication.
6. Under Settings -> Secrets and variables -> Actions, add repository secrets `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`, plus repository variable `SUPABASE_PROJECT_ID`. Never add the Supabase application secret key here unless a workflow explicitly needs it.

## 3. Supabase Free project

1. Create a Free project in the intended region. Record the project URL, publishable key, and `sb_secret_...` server key from the Connect/API settings. The server key is privileged even though RLS is enabled.
2. Apply the initial versioned migration by running `Deploy Supabase Production` manually after the GitHub Actions secrets are configured. For an intentional local fallback, link the CLI and push without seed data:

   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push
   ```

3. Verify every application table reports RLS enabled and anon/authenticated cannot select it. Verify the five sensitive RPCs grant execute only to `service_role`.
4. Confirm the `private-cv` Storage bucket exists, `public=false`, allowed MIME is PDF, and size limit is 10 MB. Do not create a public object policy.
5. In Auth settings, disable new-user signup and all unused providers. Set the production Site URL and allowed redirect URLs to the final HTTPS origin only (plus intentional preview/local entries).
6. Manually create one owner user. Copy its immutable Auth user UUID—not merely email—to `ADMIN_USER_ID`. Use a strong password and MFA if available in the selected setup.
7. Do not run `supabase/seed.sql` in production. Initial private data will be entered through `/admin`.

## 4. Vercel

1. Import the GitHub repository as a Next.js project. Do not add another runtime service.
2. Add production environment variables from `.env.example`. Use separate random values for `TOKEN_PEPPER`, `SESSION_PEPPER`, and `RATE_LIMIT_SECRET` (at least 32 bytes each). Add `SUPABASE_SECRET_KEY` only as a server environment variable.
3. Start with `NFC_MODE=disabled` until the physical Phase B card is ready. For production, use `ntag424`; never `mock`.
4. Deploy. Connect the custom domain, require HTTPS, set `NEXT_PUBLIC_SITE_URL` to its exact origin, and redeploy.
5. Update Supabase Auth Site URL/redirect allowlist to the exact domain. A paid Supabase custom domain is not needed.
6. Verify headers on `/`, `/cv`, `/api/contact`, and `/api/cv/pdf`: CSP, no-referrer, nosniff, HSTS, frame blocking; protected routes must also be `private, no-store` and noindex.
7. Confirm a production build labels `/`, `/about`, and `/privacy` static, while all protected/admin routes are dynamic.

## 5. Initial owner setup

1. Visit `/admin` and sign in with the manually created Supabase owner.
2. Enter private phone/email/contact fields under Contact.
3. Replace structured CV JSON under CV; then upload the trusted private PDF.
4. Create an application code with `cv:read` and only add `cv:download` if needed. Copy it once.
5. Open a private/incognito browser, POST it through `/unlock`, and confirm the URL becomes `/cv` without the code.
6. Revoke it and confirm the existing derived session can no longer read the CV.
7. Confirm an NFC contact grant cannot read CV and a CV-only code cannot read `/api/contact` or vCard.

## 6. NFC production setup

Follow `docs/NFC_PROVISIONING.md`. Provision a real card only after the final origin is fixed, because URL length changes offsets. Add the tag row, configure AES variables, set `NFC_MODE=ntag424`, redeploy, and complete Android/iPhone, replay, concurrency, vCard, redirect, and scope-separation tests.

## 7. Production verification

- Load `/` while Supabase is deliberately unreachable: the profile remains usable and the private panel degrades generically.
- Search downloaded public HTML/RSC/static assets for private seed markers and actual private values; find none.
- Ensure browser/network history contains no application code after exchange.
- Verify no public Storage URL, `/name.vcf`, CV file, or protected route appears in sitemap/metadata/JSON-LD.
- Inspect Vercel logs after rejected requests; ensure no codes, cookies, NFC query values, phone/email, or CV content appears. Platform request logging of raw `/nfc` query strings is a deployment residual—review Vercel log configuration/retention and avoid adding request-URL logging in application code.
- Test expiry, redemption limit, revocation, logout, tag disablement, and database downtime.

## Maintenance

Review monthly Next.js security releases and Dependabot PRs. Apply updates in a branch and rerun the complete suite. Supabase may pause a free project; this affects protected functionality only and should never be “prevented” with artificial keep-alive traffic.
