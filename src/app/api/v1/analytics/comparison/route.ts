import type { NextRequest } from "next/server";
import { apiError, apiJson, authorizeApi } from "@/lib/api";
import { getCommodityBySlug, getComparison } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await authorizeApi(request);
  if (!auth.ok) return auth.response;

  const slug = request.nextUrl.searchParams.get("commodity");
  if (!slug) return apiError("Parameter commodity wajib diisi.", 400);

  const commodity = getCommodityBySlug(slug);
  if (!commodity) return apiError("Komoditas tidak ditemukan.", 404);

  const comparison = getComparison(commodity.id);
  if (!comparison) return apiError("Data perbandingan tidak tersedia.", 404);

  return apiJson(
    {
      commodity: commodity.name,
      commodity_slug: commodity.slug,
      unit: commodity.unit_symbol,
      lowest: comparison.lowest
        ? { market: comparison.lowest.market_name, region: comparison.lowest.region_name, price: comparison.lowest.price }
        : null,
      highest: comparison.highest
        ? { market: comparison.highest.market_name, region: comparison.highest.region_name, price: comparison.highest.price }
        : null,
      median: comparison.medianPrice,
      average: comparison.average,
      spread: comparison.spread,
      spread_pct: comparison.spreadPct,
      markets: comparison.markets.map((market) => ({
        market_id: market.market_id,
        market: market.market_name,
        region: market.region_name,
        price: market.price,
        observation_date: market.observation_date,
        source: market.source_name,
      })),
    },
    { auth: auth.keyName ?? "anonymous" },
  );
}
