import type { MetadataRoute } from "next";
import { getCommodities, getSummary } from "@/lib/queries";

// Read the env at request time, not when the build prerenders this route.
export const dynamic = "force-dynamic";

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = getSummary().latest_date ?? new Date().toISOString();
  const staticRoutes = [
    "",
    "/overview",
    "/prices",
    "/compare",
    "/intelligence",
    "/assistant",
    "/community",
    "/api-docs",
    "/privacy",
    "/terms",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified,
    changeFrequency: "daily" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  let commodityRoutes: MetadataRoute.Sitemap = [];
  try {
    commodityRoutes = getCommodities().map((commodity) => ({
      url: `${base}/prices/${commodity.slug}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.6,
    }));
  } catch {
    commodityRoutes = [];
  }

  return [...staticRoutes, ...commodityRoutes];
}
