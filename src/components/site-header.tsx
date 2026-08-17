import Link from "next/link";
import { publicProfile } from "@/content/public-profile";

export function SiteHeader() {
  return (
    <header className="siteHeader">
      <div className="shell headerInner">
        <Link className="wordmark" href="/" aria-label={`${publicProfile.name}, home`}>
          <span aria-hidden="true" className="wordmarkMark">{publicProfile.initials}</span>
          <span>{publicProfile.name}</span>
        </Link>
        <nav aria-label="Primary navigation" className="mainNav">
          <Link href="/about">About this page</Link>
          <Link href="/cv" prefetch={false}>CV</Link>
        </nav>
      </div>
    </header>
  );
}
