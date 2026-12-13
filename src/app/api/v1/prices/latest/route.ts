import type { NextRequest } from "next/server";
import { apiError, apiJson, authorizeApi } from "@/lib/api";
import { getAllMarketLatest, getCommodities } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await authorizeApi(request);
  if (!auth.ok) return auth.response;

  const params = request.nextUrl.searchParams;
  const commoditySlug = params.get("commodity");
  const marketId = params.get("market_id");
  const regionId = params.get("region_id");

  const commodities = getCommodities();
  const commodityMap = new Map(commodities.map((item) => [item.id, item]));
  const slugToId = new Map(commodities.map((item) => [item.slug, item.id]));

  let rows = getAllMarketLatest();
  if (commoditySlug) {
    const id = slugToId.get(commoditySlug);
    if (!id) return apiError("Komoditas tidak ditemukan.", 404);
    rows = rows.filter((row) => row.commodity_id === id);
  }
  if (marketId) rows = rows.filter((row) => row.market_id === marketId);
  if (regionId) rows = rows.filter((row) => row.region_id === regionId);

  return apiJson(
    rows.map((row) => {
      const commodity = commodityMap.get(row.commodity_id);
      return {
        commodity: commodity?.name ?? null,
        commodity_slug: commodity?.slug ?? null,
        unit: commodity?.unit_symbol ?? null,
        market_id: row.market_id,
        market: row.market_name,
        region_id: row.region_id,
        region: row.region_name,
        price: row.price,
        observation_date: row.observation_date,
        collected_at: row.collected_at,
        source: row.source_name,
        source_type: row.source_type,
        verification_status: row.verification_status,
      };
    }),
    { count: rows.length, auth: auth.keyName ?? "anonymous" },
  );
}
