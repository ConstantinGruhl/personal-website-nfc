import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "YOUR_NAME — Personal website", short_name: "YOUR_NAME", description: "Personal website with projects, contact sharing, and optional NFC features.", start_url: "/", display: "standalone", background_color: "#f4f1eb", theme_color: "#173f35", icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" }] };
}
