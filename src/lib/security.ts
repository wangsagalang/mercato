import "server-only";
import { headers } from "next/headers";
import { getDb } from "./db";

/**
 * Persistent, process-safe throttling. Works across restarts and multiple
 * workers that share the same database. For horizontal scale, move to Redis.
 */
let lastPruneAt = 0;
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: boolean; retryAfterSeconds: number; remaining: number } {
  const db = getDb();
  const now = Date.now();

  // Keep the table bounded: the longest window is 24h, older rows are dead.
  if (now - lastPruneAt > 60_000) {
    lastPruneAt = now;
    db.prepare("DELETE FROM rate_limits WHERE window_start < ?").run(now - 24 * 60 * 60 * 1000);
  }

  const row = db
    .prepare("SELECT window_start, count FROM rate_limits WHERE key = ?")
    .get(key) as { window_start: number; count: number } | undefined;

  if (!row || now - row.window_start > windowMs) {
    db.prepare(
      `INSERT INTO rate_limits (key, window_start, count) VALUES (?,?,1)
       ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = 1`,
    ).run(key, now);
    return { ok: true, retryAfterSeconds: 0, remaining: limit - 1 };
  }

  if (row.count >= limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((row.window_start + windowMs - now) / 1000)),
      remaining: 0,
    };
  }

  db.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").run(key);
  return { ok: true, retryAfterSeconds: 0, remaining: limit - row.count - 1 };
}

export async function getClientIp(): Promise<string> {
  // Never trust a client-supplied X-Forwarded-For unless a trusted proxy
  // overwrites it. Without that, rotating the header would bypass every limit.
  if (process.env.TRUST_PROXY !== "true") return "local";
  const store = await headers();
  const forwarded = store.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return store.get("x-real-ip") ?? "local";
}

/** Defense-in-depth on top of Next.js' built-in Server Action origin check. */
export async function assertSameOrigin(): Promise<void> {
  const store = await headers();
  const origin = store.get("origin");
  if (!origin) return;
  const host = store.get("host");
  try {
    if (new URL(origin).host !== host) {
      throw new Error("Permintaan lintas origin ditolak.");
    }
  } catch {
    throw new Error("Origin permintaan tidak valid.");
  }
}

export function rateLimitMessage(retryAfterSeconds: number): string {
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return `Terlalu banyak permintaan. Coba lagi dalam ${minutes} menit.`;
}
