import type { NextRequest } from "next/server";
import { apiJson, authorizeApi } from "@/lib/api";
import { getMarkets } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await authorizeApi(request);
  if (!auth.ok) return auth.response;

  const regionId = request.nextUrl.searchParams.get("region_id") ?? undefined;
  const markets = getMarkets(regionId);

  return apiJson(
    markets.map((market) => ({
      id: market.id,
      name: market.name,
      slug: market.slug,
      region_id: market.region_id,
      region: market.region_name,
      address: market.address,
      latitude: market.latitude,
      longitude: market.longitude,
      market_type: market.market_type,
      is_active: Boolean(market.is_active),
    })),
    { count: markets.length, auth: auth.keyName ?? "anonymous" },
  );
}
