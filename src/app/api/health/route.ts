import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Platform health check. The database import is dynamic so a runtime problem
 * (missing node:sqlite, missing demo DB) is reported instead of a blank 500.
 */
export async function GET() {
  try {
    const { getDb } = await import("@/lib/db");
    getDb().prepare("SELECT 1").get();
    return NextResponse.json({ ok: true, node: process.version });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        node: process.version,
        readOnly: process.env.MERCATO_READ_ONLY ?? null,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 503 },
    );
  }
}
