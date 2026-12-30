import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteUrl";

/* robots.txt: everything may be read except the hidden style page and the form's address */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/style", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
