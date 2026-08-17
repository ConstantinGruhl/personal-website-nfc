import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Shield } from "@/components/icons";
import { UnlockForm } from "./unlock-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Enter access code", description: "Exchange an invitation code for access to selected content.", robots: { index: false, follow: false, nocache: true } };

export default function UnlockPage() {
  return (
    <div className="protectedShell">
      <section className="panel" aria-labelledby="unlock-title">
        <div className="lockedIcon"><Lock /></div>
        <p className="eyebrow">Optional protected content</p>
        <h1 id="unlock-title">Open the invited view.</h1>
        <p className="panelIntro">Use the invitation code shared with you. A valid code creates a limited, revocable session in this browser.</p>
        <UnlockForm />
        <div className="architectureCallout spacedCallout"><Shield /><span><strong>Designed to leave less behind.</strong><small>Codes are high-entropy, digest-only at rest, and removed after exchange.</small></span></div>
        <p className="smallText muted"><Link href="/about">Read how access capabilities work</Link></p>
      </section>
    </div>
  );
}
