import type { MetadataRoute } from "next";
import { PROJECTS } from "@/content/site";
import { SITE_URL } from "@/lib/siteUrl";

/* sitemap.xml: the home page, About, Projects and each project's page */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/about", "/projects", ...PROJECTS.map((p) => `/projects/${p.slug}`)].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
