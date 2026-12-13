import type { NextRequest } from "next/server";
import { apiJson, authorizeApi } from "@/lib/api";
import { getRegions } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await authorizeApi(request);
  if (!auth.ok) return auth.response;

  const regions = getRegions();
  return apiJson(
    regions.map((region) => ({
      id: region.id,
      name: region.name,
      type: region.region_type,
      province_code: region.province_code,
      latitude: region.latitude,
      longitude: region.longitude,
    })),
    { count: regions.length, auth: auth.keyName ?? "anonymous" },
  );
}
