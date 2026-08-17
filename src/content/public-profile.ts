export type PublicLink = {
  label: string;
  href: string;
  kind: "github" | "linkedin" | "website" | "project";
};

export type PublicProject = {
  name: string;
  description: string;
  href: string;
  tags: readonly string[];
};

export type PublicProfile = {
  name: string;
  initials: string;
  role: string;
  eyebrow: string;
  bio: string;
  location?: string;
  availability: string;
  links: readonly PublicLink[];
  projects: readonly PublicProject[];
};

/**
 * Everything in this file is intentionally public and may appear in HTML,
 * metadata, source maps, search indexes, and client bundles. Keep private
 * contact details, CV content, tokens, and credentials out of this file.
 */
export const publicProfile: PublicProfile = {
  name: "YOUR_NAME",
  initials: "YN",
  role: "YOUR_ROLE",
  eyebrow: "Personal website · Projects · NFC contact",
  bio: "Replace this with a concise public introduction: what you build, how you work, and the kind of problems you care about.",
  location: "YOUR_PUBLIC_LOCATION",
  availability: "Open to thoughtful conversations and selected opportunities.",
  links: [
    {
      label: "GitHub",
      href: "https://github.com/YOUR_GITHUB_HANDLE",
      kind: "github",
    },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/YOUR_LINKEDIN_HANDLE",
      kind: "linkedin",
    },
    {
      label: "Portfolio",
      href: "https://YOUR_WEBSITE_URL.example",
      kind: "website",
    },
  ],
  projects: [
    {
      name: "YOUR_PUBLIC_PROJECT",
      description:
        "A short, outcome-focused description of an intentionally public project.",
      href: "https://YOUR_PROJECT_URL.example",
      tags: ["YOUR_DISCIPLINE", "YOUR_TECHNOLOGY"],
    },
  ],
};
