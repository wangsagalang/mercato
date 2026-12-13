import type { NextRequest } from "next/server";
import { apiError, apiJson, authorizeApi, parseInteger } from "@/lib/api";
import {
  computeStats,
  getCommodityBySlug,
  getCommoditySeries,
  getCommodityStats,
} from "@/lib/queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await authorizeApi(request);
  if (!auth.ok) return auth.response;

  const params = request.nextUrl.searchParams;
  const slug = params.get("commodity");
  if (!slug) return apiError("Parameter commodity wajib diisi.", 400);

  const commodity = getCommodityBySlug(slug);
  if (!commodity) return apiError("Komoditas tidak ditemukan.", 404);

  const days = parseInteger(params.get("days"), 30, 1, 365);
  const marketId = params.get("market_id") ?? undefined;
  const series = getCommoditySeries(commodity.id, days, marketId);
  const stats = marketId
    ? computeStats(series)
    : getCommodityStats(commodity.id, days);

  return apiJson(
    {
      commodity: commodity.name,
      commodity_slug: commodity.slug,
      unit: commodity.unit_symbol,
      market_id: marketId ?? null,
      days,
      series,
      statistics: stats,
    },
    { auth: auth.keyName ?? "anonymous" },
  );
}
