import type { NextRequest } from "next/server";
import { apiError, apiJson, authorizeApi } from "@/lib/api";
import { getCommodities, getCommoditySnapshots } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await authorizeApi(request);
  if (!auth.ok) return auth.response;

  const category = request.nextUrl.searchParams.get("category");
  const search = request.nextUrl.searchParams.get("q")?.toLowerCase();
  const snapshots = getCommoditySnapshots();
  let rows = snapshots;
  if (category) rows = rows.filter((row) => row.category_slug === category);
  if (search) rows = rows.filter((row) => row.name.toLowerCase().includes(search));

  return apiJson(
    rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      category: { id: row.category_id, name: row.category_name, slug: row.category_slug },
      unit: row.unit_symbol,
      latest_average: row.latest_avg,
      latest_min: row.latest_min,
      latest_max: row.latest_max,
      change_7d_pct: row.change_pct,
      market_count: row.market_count,
      last_observed_at: row.last_observed_at,
      sources: row.source_names ? row.source_names.split(",") : [],
    })),
    { count: rows.length, available_commodities: getCommodities().length, auth: auth.keyName ?? "anonymous" },
  );
}
