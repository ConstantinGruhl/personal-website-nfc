import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy", description: "Factual privacy information for this website.", alternates: { canonical: "/privacy" } };
export const dynamic = "force-static";

export default function PrivacyPage() {
  return (
    <article className="shell legalPage">
      <header className="pageIntro"><p className="eyebrow">Privacy</p><h1>What this site processes</h1><p className="lede">This is a technical template reflecting the application’s default behavior. The owner must complete the marked details and obtain legal advice appropriate to their jurisdiction.</p></header>
      <section><h2>Controller and contact</h2><p><strong>OWNER_NAME_AND_POSTAL_ADDRESS — TO BE COMPLETED</strong></p><p><strong>PRIVACY_CONTACT — TO BE COMPLETED</strong></p></section>
      <section><h2>Public website and hosting</h2><p>The public profile is delivered by Vercel. As with ordinary web hosting, Vercel may process request metadata such as IP address, timestamp, requested resource, user agent, and operational logs. Complete the legal basis, retention, and processor details for the actual deployment.</p></section>
      <section><h2>Necessary access session</h2><p>If you use NFC or exchange an application code, this site stores a necessary HttpOnly cookie named <code>__Host-access</code>. It contains an opaque random session secret, not contact or CV data. The server stores only a keyed digest and scoped grants with expiry/revocation state.</p></section>
      <section><h2>Codes, NFC, and security events</h2><p>Application codes are not stored in plaintext. NFC verification uses authenticated dynamic tag data and a counter. Minimal events such as successful redemption, rejection category, revocation, or replay rejection may be recorded without raw codes, session secrets, AES keys, private contact fields, or CV content.</p></section>
      <section><h2>Abuse prevention</h2><p>Repeated failed code attempts can create a temporary rate-limit record. An IP-derived value, if available, is transformed with a rotating keyed HMAC before storage; the plaintext IP is not placed in the application database. Records expire automatically and are used only to protect the access form.</p></section>
      <section><h2>Supabase</h2><p>Protected contact information, CV content, access metadata, and a private PDF are stored in the configured Supabase region. Supabase provides PostgreSQL, owner authentication, and private object storage. Complete the deployment-specific processor, region, retention, and transfer information.</p></section>
      <section><h2>Tracking and external links</h2><p>No advertising analytics, pixels, or behavioral tracking scripts are included by default. External professional links are opened only when selected; their providers then process the request under their own terms.</p></section>
      <section><h2>Retention and rights</h2><p><strong>RETENTION_PERIODS_AND_DATA_SUBJECT_RIGHTS_PROCESS — TO BE COMPLETED.</strong> The default design supports expiry and revocation of tokens, sessions, grants, rate-limit records, and minimal audit events.</p></section>
      <p className="legalNotice">Last technical template update: 17 August 2026. This page is not legal advice.</p>
    </article>
  );
}
