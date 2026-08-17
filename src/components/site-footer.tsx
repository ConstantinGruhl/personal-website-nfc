import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="siteFooter">
      <div className="shell footerInner">
        <p>Personal website with optional NFC contact sharing.</p>
        <nav aria-label="Legal and project information">
          <Link href="/about">How it works</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/imprint">Imprint</Link>
        </nav>
      </div>
    </footer>
  );
}
