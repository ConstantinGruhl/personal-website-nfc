import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com";
  return { rules: [{ userAgent: "*", allow: ["/", "/about", "/privacy"], disallow: ["/admin", "/api", "/cv", "/nfc", "/unlock"] }], sitemap: `${base}/sitemap.xml` };
}
