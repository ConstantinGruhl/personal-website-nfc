import type { CvDocument as CvDocumentType } from "@/lib/validation/models";
import { Download } from "@/components/icons";

type Props = { cv: CvDocumentType; canDownload: boolean };

export function CvDocument({ cv, canDownload }: Props) {
  return (
    <article className="cvPage">
      <header className="cvHeader">
        <p className="eyebrow">Private curriculum vitae</p>
        <h1>{cv.name}</h1>
        <p className="cvHeadline">{cv.headline}</p>
        <p className="cvSummary">{cv.summary}</p>
        <div className="cvToolbar">
          {canDownload ? <a className="button buttonSecondary" href="/api/cv/pdf"><Download /> Download PDF</a> : null}
          <form action="/api/access/logout" method="post"><button className="button" type="submit">End private session</button></form>
        </div>
      </header>

      {cv.experience.length ? <section className="cvSection" aria-labelledby="experience-heading"><h2 id="experience-heading">Experience</h2><div className="timeline">{cv.experience.map((item, index) => <article className="timelineItem" key={`${item.organization}-${item.role}-${index}`}><h3>{item.role} · {item.organization}</h3><div className="timelineMeta">{item.start} — {item.end}{item.location ? ` · ${item.location}` : ""}</div>{item.summary ? <p>{item.summary}</p> : null}{item.highlights.length ? <ul>{item.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul> : null}</article>)}</div></section> : null}

      {cv.education.length ? <section className="cvSection" aria-labelledby="education-heading"><h2 id="education-heading">Education</h2><div className="timeline">{cv.education.map((item, index) => <article className="timelineItem" key={`${item.institution}-${index}`}><h3>{item.qualification}</h3><div className="timelineMeta">{item.institution} · {item.start ? `${item.start} — ` : ""}{item.end}</div>{item.details ? <p>{item.details}</p> : null}</article>)}</div></section> : null}

      {cv.skills.length ? <section className="cvSection" aria-labelledby="skills-heading"><h2 id="skills-heading">Skills</h2><div>{cv.skills.map((group) => <div className="skillGroup" key={group.category}><h3>{group.category}</h3><p>{group.items.join(" · ")}</p></div>)}</div></section> : null}

      {cv.projects.length ? <section className="cvSection" aria-labelledby="projects-heading"><h2 id="projects-heading">Selected projects</h2><div className="timeline">{cv.projects.map((project) => <article className="timelineItem" key={project.name}><h3>{project.url ? <a href={project.url} rel="noopener noreferrer" target="_blank">{project.name}</a> : project.name}</h3><p>{project.description}</p></article>)}</div></section> : null}

      {cv.certifications.length ? <section className="cvSection" aria-labelledby="certifications-heading"><h2 id="certifications-heading">Certifications</h2><ul>{cv.certifications.map((item) => <li key={item}>{item}</li>)}</ul></section> : null}
      {cv.languages.length ? <section className="cvSection" aria-labelledby="languages-heading"><h2 id="languages-heading">Languages</h2><p>{cv.languages.join(" · ")}</p></section> : null}
    </article>
  );
}
