import type { Metadata } from "next";

export const metadata: Metadata = { title: "Imprint", robots: { index: false, follow: false } };
export const dynamic = "force-static";

export default function ImprintPage() {
  return (
    <article className="shell legalPage compactLegal">
      <header className="pageIntro"><p className="eyebrow">Imprint</p><h1>Owner information</h1><p className="lede">Complete every placeholder before deployment. Requirements depend on jurisdiction and use; this is not legal advice.</p></header>
      <section><h2>Information provider</h2><p><strong>YOUR_FULL_LEGAL_NAME</strong><br />YOUR_STREET_AND_NUMBER<br />YOUR_POSTCODE_AND_CITY<br />YOUR_COUNTRY</p></section>
      <section><h2>Contact</h2><p>YOUR_PUBLIC_LEGAL_CONTACT_EMAIL<br />YOUR_REQUIRED_TELEPHONE_OR_OTHER_CONTACT</p></section>
      <section><h2>Additional disclosures</h2><p>YOUR_PROFESSIONAL_TITLE / REGISTER / VAT INFORMATION, IF LEGALLY REQUIRED</p></section>
      <p className="legalNotice">Placeholder imprint — owner completion and legal review required.</p>
    </article>
  );
}
