import type { Metadata } from "next";
import { ArrowUpRight, Lock, Nfc, Shield } from "@/components/icons";

export const metadata: Metadata = { title: "About this website", description: "How this personal website combines a public profile, NFC contact sharing, and optional protected content.", alternates: { canonical: "/about" } };
export const dynamic = "force-static";

const layers = [
  { number: "01", title: "Personal profile", text: "Introduce yourself through a fast public profile with selected projects, links, and the information you choose to publish." },
  { number: "02", title: "NFC contact sharing", text: "Optionally connect a compatible NFC tag. A verified tap can reveal contact information and provide a downloadable vCard." },
  { number: "03", title: "Protected content", text: "Optionally share a CV or selected information with invited visitors. Access codes can expire, be revoked, and grant only the permissions you choose." },
];

export default function AboutPage() {
  return (
    <div className="shell contentPage aboutPage">
      <header className="pageIntro">
        <p className="eyebrow">About this website</p>
        <h1>One personal website.<br />Multiple ways to connect.</h1>
        <p className="lede">Start with a clean public profile, then enable the modules that fit your needs: NFC contact sharing, a private CV, invitation codes, and an owner-only admin area.</p>
      </header>

      <section className="layerGrid" aria-label="Website features">
        {layers.map((layer) => <article className="layerCard" key={layer.number}><span>{layer.number}</span><h2>{layer.title}</h2><p>{layer.text}</p></article>)}
      </section>

      <section className="diagramSection" aria-labelledby="architecture-title">
        <div className="sectionHeading"><div><p className="eyebrow">Architecture</p><h2 id="architecture-title">A simple profile with optional modules</h2></div><Shield /></div>
        <div className="architectureDiagram" role="img" aria-label="Public visitors receive a static Vercel page. Optional NFC taps and access codes are verified by the Next.js server, create scoped sessions, and retrieve selected data from Supabase.">
          <div className="diagramColumn">
            <div className="diagramNode"><span>Website visitor</span><small>Public profile</small></div>
            <div className="diagramNode"><Nfc /><span>NFC card</span><small>Optional secure tap</small></div>
            <div className="diagramNode"><Lock /><span>Access code</span><small>Optional invitation</small></div>
          </div>
          <div className="diagramArrow" aria-hidden="true">→</div>
          <div className="diagramColumn">
            <div className="diagramNode highlightNode"><span>Vercel + Next.js</span><small>Pages and server functions</small></div>
            <div className="diagramNode"><span>Scoped session</span><small>When protected access is used</small></div>
          </div>
          <div className="diagramArrow" aria-hidden="true">→</div>
          <div className="diagramColumn">
            <div className="diagramNode"><span>Public profile</span><small>Local content</small></div>
            <div className="diagramNode"><span>Supabase</span><small>Optional contact and CV data</small></div>
            <div className="diagramNode"><span>Contact / CV</span><small>Permission checked</small></div>
          </div>
        </div>
      </section>

      <section className="proseGrid">
        <article><h2>NFC contact sharing</h2><p>The advanced production option supports NXP NTAG 424 DNA Secure Dynamic Messaging. Each tap can produce authenticated dynamic data, which the server validates before it creates a temporary contact grant. A development mock mode makes the flow testable without a physical tag.</p></article>
        <article><h2>Optional protected content</h2><p>Visitors can use a high-entropy invitation code without creating an account. Each code grants only the selected capability, such as viewing a CV or downloading its PDF, and can be expired or revoked by the owner.</p></article>
        <article><h2>Minimal analytics by default</h2><p>The template does not include advertising trackers. Security events use minimal identifiers, raw credentials are never logged, and rate-limit records use a keyed pseudonymous value instead of a plaintext IP address.</p></article>
        <article><h2>Production-ready foundations</h2><p>Next.js, GitHub Actions, Vercel, Supabase, and the optional secure tag have defined responsibilities. Server-side authorization, revocation, Row Level Security, caching controls, and careful defaults provide a solid base for customization.</p></article>
      </section>

      <a className="textLink" href="https://github.com/ConstantinGruhl/personal-website-nfc" target="_blank" rel="noopener noreferrer">View the project on GitHub <ArrowUpRight /></a>
    </div>
  );
}
