import type { NextRequest } from "next/server";
import { authorizeApi } from "@/lib/api";
import { getObservationsForExport } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function escape(value: string | number | null | undefined): string {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: NextRequest) {
  const auth = await authorizeApi(request);
  if (!auth.ok) return auth.response;

  const params = request.nextUrl.searchParams;
  const rows = getObservationsForExport({
    commoditySlug: params.get("commodity") ?? undefined,
    marketId: params.get("market_id") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  });

  const header = [
    "commodity",
    "market",
    "region",
    "price",
    "unit",
    "observation_date",
    "source",
    "source_type",
    "reference",
  ];
  const body = [
    header.join(","),
    ...rows.map((row) =>
      [
        row.commodity_name,
        row.market_name,
        row.region_name,
        row.price,
        row.unit_symbol,
        row.observation_date,
        row.source_name,
        row.source_type,
        row.source_reference,
      ]
        .map(escape)
        .join(","),
    ),
  ].join("\n");

  return new Response(`\uFEFF${body}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mercato-prices-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
      "X-Row-Count": String(rows.length),
      "Access-Control-Allow-Origin": "*",
    },
  });
}
