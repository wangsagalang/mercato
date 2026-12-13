import "server-only";
import { NextResponse } from "next/server";
import { getDb } from "./db";
import { sha256 } from "./password";
import { checkRateLimit, getClientIp } from "./security";
import { apiKeyRequired, readOnlyMode } from "./config";

export const API_NOTE =
  "Dataset demonstrasi MERCATO. Bukan kutipan harga resmi terkini. Setiap observasi menyertakan sumber dan tanggal.";

export function apiJson(data: unknown, meta: Record<string, unknown> = {}, status = 200) {
  return NextResponse.json(
    {
      data,
      meta: {
        generated_at: new Date().toISOString(),
        dataset: "mercato-demo",
        note: API_NOTE,
        ...meta,
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

export function apiError(message: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json(
    { error: { message, status, ...extra } },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}

type AuthResult =
  | { ok: true; keyName: string | null; limit: number }
  | { ok: false; response: NextResponse };

/**
 * Read-only API access. API keys are optional unless MERCATO_REQUIRE_API_KEY=true.
 * Rate limits are persisted in SQLite so they survive restarts.
 */
export async function authorizeApi(request: Request): Promise<AuthResult> {
  const requireKey = apiKeyRequired();
  const header = request.headers.get("authorization");
  const raw = header?.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : null;

  let keyName: string | null = null;
  let rateKey = "";

  if (raw) {
    const row = getDb()
      .prepare("SELECT id, name, last_used_at FROM api_keys WHERE key_hash = ? AND is_active = 1")
      .get(sha256(raw)) as { id: string; name: string; last_used_at: string | null } | undefined;
    if (!row) {
      return { ok: false, response: apiError("API key tidak valid atau sudah dicabut.", 401) };
    }
    keyName = row.name;
    rateKey = `api:key:${sha256(raw).slice(0, 16)}`;
    if (!row.last_used_at || Date.now() - Date.parse(row.last_used_at) > 60_000) {
      getDb()
        .prepare("UPDATE api_keys SET last_used_at = ? WHERE id = ?")
        .run(new Date().toISOString(), row.id);
    }
  } else if (requireKey) {
    return {
      ok: false,
      response: apiError("API key diperlukan. Kirim header Authorization: Bearer <key>.", 401),
    };
  } else {
    rateKey = `api:ip:${await getClientIp()}`;
  }

  const limit = raw ? 300 : 60;
  // Read-only portfolio mode has no writable rate-limit table.
  if (!readOnlyMode()) {
    const throttle = checkRateLimit(rateKey, limit, 60_000);
    if (!throttle.ok) {
      return {
        ok: false,
        response: apiError("Batas permintaan terlampaui.", 429, {
          retry_after_seconds: throttle.retryAfterSeconds,
        }),
      };
    }
  }

  return { ok: true, keyName, limit };
}

export function parseInteger(value: string | null, fallback: number, min: number, max: number) {
  if (value === null || value.trim() === "") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}
