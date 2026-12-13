import type { NextRequest } from "next/server";
import { apiError, apiJson, authorizeApi } from "@/lib/api";
import {
  getCommodityBySlug,
  getCommodityMarketLatest,
  getCommoditySeries,
  getCommoditySnapshot,
  getCommodityStats,
} from "@/lib/queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await authorizeApi(request);
  if (!auth.ok) return auth.response;

  const { slug } = await params;
  const commodity = getCommodityBySlug(slug);
  if (!commodity) return apiError("Komoditas tidak ditemukan.", 404);

  const snapshot = getCommoditySnapshot(slug);
  const markets = getCommodityMarketLatest(commodity.id);
  const series = getCommoditySeries(commodity.id, 30);
  const stats = getCommodityStats(commodity.id, 30);

  return apiJson(
    {
      id: commodity.id,
      name: commodity.name,
      slug: commodity.slug,
      description: commodity.description,
      category: { name: commodity.category_name, slug: commodity.category_slug },
      unit: commodity.unit_symbol,
      latest_average: snapshot?.latest_avg ?? null,
      latest_min: snapshot?.latest_min ?? null,
      latest_max: snapshot?.latest_max ?? null,
      change_7d_pct: snapshot?.change_pct ?? null,
      last_observed_at: snapshot?.last_observed_at ?? null,
      statistics_30d: stats,
      markets: markets.map((market) => ({
        market_id: market.market_id,
        market: market.market_name,
        region: market.region_name,
        price: market.price,
        observation_date: market.observation_date,
        source: market.source_name,
        source_type: market.source_type,
      })),
      history_30d: series,
    },
    { auth: auth.keyName ?? "anonymous" },
  );
}
