import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb, refreshDataFreshness } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Minimal scheduled maintenance hook. Protect with CRON_SECRET and call from
 * your scheduler. Recomputes derived freshness, which otherwise happens lazily
 * when the database connection is first opened.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 });
  }

  const changed = refreshDataFreshness(getDb());
  revalidatePath("/overview");
  revalidatePath("/prices");
  revalidatePath("/admin");
  revalidatePath("/admin/pipeline");
  return NextResponse.json({
    ok: true,
    refreshed: changed,
    generated_at: new Date().toISOString(),
  });
}
