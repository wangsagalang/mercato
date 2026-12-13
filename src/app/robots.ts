import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config";

// Read the env at request time, not when the build prerenders this route.
export const dynamic = "force-dynamic";

const base = siteUrl();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/dashboard", "/alerts", "/settings", "/profile", "/api/evidence", "/api/v1/export"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
