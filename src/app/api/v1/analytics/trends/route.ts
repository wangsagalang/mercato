import type { NextRequest } from "next/server";
import { apiError, apiJson, authorizeApi, parseInteger } from "@/lib/api";
import { getIntelligenceOverview } from "@/lib/analytics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await authorizeApi(request);
  if (!auth.ok) return auth.response;

  const params = request.nextUrl.searchParams;
  const direction = params.get("direction");
  const limit = parseInteger(params.get("limit"), 28, 1, 100);
  const overview = getIntelligenceOverview();
  let list = overview.list;
  if (direction === "up") list = overview.rising;
  if (direction === "down") list = overview.falling;

  return apiJson(
    list.slice(0, limit).map((item) => ({
      commodity: item.snapshot.name,
      commodity_slug: item.snapshot.slug,
      unit: item.snapshot.unit_symbol,
      latest_average: item.snapshot.latest_avg,
      change_7d_pct: item.snapshot.change_pct,
      trend_30d: {
        direction: item.trend30?.direction ?? null,
        change_pct: item.trend30?.changePct ?? null,
        slope_pct_per_day: item.trend30?.slopePctPerDay ?? null,
      },
      volatility_30d: item.volatility30,
      regional_spread_pct: item.regionalSpreadPct,
      forecast_7d: item.forecast
        ? {
            estimate: item.forecast.points[item.forecast.points.length - 1]?.estimate ?? null,
            lower: item.forecast.points[item.forecast.points.length - 1]?.lower ?? null,
            upper: item.forecast.points[item.forecast.points.length - 1]?.upper ?? null,
            confidence: item.forecast.confidence,
            method: item.forecast.method,
          }
        : null,
    })),
    {
      count: list.length,
      anomalies: overview.anomalies.map((item) => ({
        commodity_slug: item.slug,
        date: item.date,
        change_pct: item.change_pct,
        z_score: item.z_score,
      })),
      auth: auth.keyName ?? "anonymous",
    },
  );
}
