import Link from "next/link";
import { ArrowUpRight, FileText, Shield } from "@/components/icons";
import { ContactReveal } from "@/components/contact-reveal";
import { publicProfile } from "@/content/public-profile";

export const dynamic = "force-static";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: publicProfile.name,
    jobTitle: publicProfile.role,
    description: publicProfile.bio,
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com",
    sameAs: publicProfile.links.map((link) => link.href),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c") }} />
      <div className="shell homePage">
        <section className="hero" aria-labelledby="profile-name">
          <div className="avatarWrap" aria-hidden="true">
            <div className="avatar">{publicProfile.initials}</div>
            <span className="availabilityDot" />
          </div>
          <div className="heroCopy">
            <p className="eyebrow">{publicProfile.eyebrow}</p>
            <h1 id="profile-name">{publicProfile.name}</h1>
            <p className="heroRole">{publicProfile.role}</p>
            <p className="heroBio">{publicProfile.bio}</p>
            <div className="heroMeta">
              {publicProfile.location ? <span>{publicProfile.location}</span> : null}
              <span>{publicProfile.availability}</span>
            </div>
            <nav className="socialLinks" aria-label="Professional profiles">
              {publicProfile.links.map((link) => (
                <a key={link.label} href={link.href} rel="me noopener noreferrer" target="_blank">
                  {link.label}<ArrowUpRight />
                </a>
              ))}
            </nav>
          </div>
        </section>

        <ContactReveal />

        <section className="sectionBlock" aria-labelledby="selected-work-title">
          <div className="sectionHeading">
            <div>
              <p className="eyebrow">Selected work</p>
              <h2 id="selected-work-title">Public projects</h2>
            </div>
            <p className="muted">A small selection of projects and work.</p>
          </div>
          <div className="projectGrid">
            {publicProfile.projects.map((project) => (
              <a className="projectCard" href={project.href} target="_blank" rel="noopener noreferrer" key={project.name}>
                <div className="projectTop"><h3>{project.name}</h3><ArrowUpRight /></div>
                <p>{project.description}</p>
                <ul className="tagList" aria-label="Technologies">
                  {project.tags.map((tag) => <li key={tag}>{tag}</li>)}
                </ul>
              </a>
            ))}
          </div>
        </section>

        <section className="accessPanel" aria-labelledby="cv-access-title">
          <div className="accessIcon"><FileText /></div>
          <div>
            <p className="eyebrow">Optional protected content</p>
            <h2 id="cv-access-title">Share more when it is relevant.</h2>
            <p className="muted">An access code can unlock an optional CV or other selected information for invited visitors.</p>
          </div>
          <Link className="button" href="/unlock" prefetch={false}>Enter access code <ArrowUpRight /></Link>
        </section>

        <Link href="/about" className="architectureCallout">
          <Shield />
          <span><strong>More than a static personal profile.</strong><small>Explore NFC contact sharing and optional protected content.</small></span>
          <ArrowUpRight />
        </Link>
      </div>
    </>
  );
}
