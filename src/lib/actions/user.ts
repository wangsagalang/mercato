"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDb } from "../db";
import { getCurrentUser } from "../auth";
import { logAudit } from "../audit";
import { addDays, todayWIB } from "../format";
import { assertSameOrigin, checkRateLimit, rateLimitMessage } from "../security";
import { safeRedirectPath } from "../redirects";
import { saveEvidence, deleteEvidence } from "../uploads";
import type { ActionState } from "../action-state";

export async function toggleWatchlistAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  const commodityId = String(formData.get("commodity_id") ?? "");
  const marketId = String(formData.get("market_id") ?? "");
  const redirectTo = safeRedirectPath(formData.get("redirect_to"), "/prices");

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(redirectTo)}`);
  }
  if (!commodityId || !marketId) return;

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM watchlists WHERE user_id = ? AND commodity_id = ? AND market_id = ?")
    .get(user.id, commodityId, marketId) as { id: string } | undefined;

  const desiredRaw = formData.get("watched");
  const desired = desiredRaw === "1" ? true : desiredRaw === "0" ? false : null;
  const shouldWatch = desired === null ? !existing : desired;

  if (shouldWatch && !existing) {
    db.prepare(
      "INSERT INTO watchlists (id, user_id, commodity_id, market_id, created_at) VALUES (?,?,?,?,?)",
    ).run(randomUUID(), user.id, commodityId, marketId, new Date().toISOString());
  } else if (!shouldWatch && existing) {
    db.prepare("DELETE FROM watchlists WHERE id = ?").run(existing.id);
    logAudit({
      actorId: user.id,
      action: "watchlist.remove",
      entityType: "watchlist",
      entityId: existing.id,
      oldValues: { commodity_id: commodityId, market_id: marketId },
    });
  }

  revalidatePath("/dashboard");
  revalidatePath(redirectTo);
}

const submissionSchema = z.object({
  commodity_id: z.string().min(1, "Pilih komoditas."),
  market_id: z.string().min(1, "Pilih pasar."),
  price: z.coerce
    .number({ message: "Harga wajib berupa angka." })
    .int("Harga harus bilangan bulat rupiah.")
    .positive("Harga harus lebih dari 0.")
    .max(50_000_000, "Harga tidak wajar. Periksa kembali."),
  observation_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
  evidence_url: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || /^https?:\/\/.+/i.test(v), "URL bukti tidak valid."),
  notes: z.string().trim().max(500, "Catatan maksimal 500 karakter.").optional(),
});

export async function submitCommunityPriceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertSameOrigin();
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Anda harus masuk untuk mengirim laporan harga." };
  }

  const throttle = checkRateLimit(`submit:${user.id}`, 10, 24 * 60 * 60 * 1000);
  if (!throttle.ok) return { error: rateLimitMessage(throttle.retryAfterSeconds) };

  const parsed = submissionSchema.safeParse({
    commodity_id: formData.get("commodity_id"),
    market_id: formData.get("market_id"),
    price: formData.get("price"),
    observation_date: formData.get("observation_date"),
    evidence_url: formData.get("evidence_url"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data laporan tidak valid." };
  }

  const data = parsed.data;
  const today = todayWIB();
  if (data.observation_date > today) {
    return { error: "Tanggal pengamatan tidak boleh melewati hari ini." };
  }
  if (data.observation_date < addDays(today, -30)) {
    return { error: "Tanggal pengamatan maksimal 30 hari ke belakang." };
  }

  let evidenceUrl = data.evidence_url ?? null;

  const db = getDb();
  const commodity = db
    .prepare(
      `SELECT c.id, c.name, c.default_unit_id, u.symbol AS unit_symbol
         FROM commodities c JOIN units u ON u.id = c.default_unit_id
        WHERE c.id = ? AND c.is_active = 1`,
    )
    .get(data.commodity_id) as
    | { id: string; name: string; default_unit_id: string; unit_symbol: string }
    | undefined;
  if (!commodity) return { error: "Komoditas tidak ditemukan." };

  const market = db
    .prepare("SELECT id FROM markets WHERE id = ? AND is_active = 1")
    .get(data.market_id) as { id: string } | undefined;
  if (!market) return { error: "Pasar tidak ditemukan." };

  const duplicate = db
    .prepare(
      `SELECT id, observation_date FROM community_submissions
        WHERE user_id = ? AND commodity_id = ? AND market_id = ?
          AND observation_date = ? AND status IN ('pending','under_review','approved')`,
    )
    .get(user.id, data.commodity_id, data.market_id, data.observation_date);
  if (duplicate) {
    return { error: "Laporan untuk komoditas, pasar, dan tanggal yang sama sudah ada." };
  }

  const evidenceFile = formData.get("evidence_file");
  if (evidenceFile instanceof File && evidenceFile.size > 0) {
    const uploaded = await saveEvidence(evidenceFile);
    if (uploaded.error) return { error: uploaded.error };
    evidenceUrl = uploaded.path ?? null;
  }

  // Suspicious price check against the latest verified market price.
  const latestVerified = db
    .prepare(
      `SELECT price FROM price_observations
        WHERE commodity_id = ? AND market_id = ? AND verification_status = 'verified'
        ORDER BY observation_date DESC LIMIT 1`,
    )
    .get(data.commodity_id, data.market_id) as { price: number } | undefined;

  let status = "pending";
  let suspiciousNote: string | null = null;
  if (latestVerified && latestVerified.price > 0) {
    const deviation = Math.abs(data.price - latestVerified.price) / latestVerified.price;
    if (deviation > 0.35) {
      status = "flagged";
      suspiciousNote = `Harga menyimpang ${(deviation * 100).toFixed(0)}% dari observasi terakhir (${latestVerified.price}).`;
    }
  }

  const id = randomUUID();
  const now = new Date().toISOString();
  try {
    db.prepare(
      `INSERT INTO community_submissions
        (id, user_id, commodity_id, market_id, price, unit_id, observation_date, evidence_url,
         notes, status, reviewed_by, reviewed_at, rejection_reason, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      id,
      user.id,
      data.commodity_id,
      data.market_id,
      data.price,
      commodity.default_unit_id,
      data.observation_date,
      evidenceUrl,
      [data.notes, suspiciousNote].filter(Boolean).join(" ") || null,
      status,
      null,
      null,
      null,
      now,
    );
  } catch {
    await deleteEvidence(evidenceUrl).catch(() => {});
    return { error: "Laporan gagal disimpan. Coba lagi." };
  }

  logAudit({
    actorId: user.id,
    action: "community.submit",
    entityType: "community_submission",
    entityId: id,
    newValues: { ...data, status },
  });

  const moderators = db
    .prepare("SELECT id FROM users WHERE role IN ('admin','moderator')")
    .all() as { id: string }[];
  const notify = db.prepare(
    "INSERT INTO notifications (id, user_id, title, message, notification_type, is_read, created_at) VALUES (?,?,?,?,?,?,?)",
  );
  for (const moderator of moderators) {
    notify.run(
      randomUUID(),
      moderator.id,
      "Laporan harga baru menunggu moderasi",
      `${commodity.name} di pasar terpilih dilaporkan oleh ${user.full_name}. Status awal: ${status}.`,
      "moderation",
      0,
      now,
    );
  }

  revalidatePath("/community");
  revalidatePath("/admin/moderation");
  revalidatePath("/admin");

  return {
    ok: true,
    message:
      status === "flagged"
        ? "Laporan diterima dan ditandai untuk pemeriksaan karena harga menyimpang jauh. Moderator akan meninjau bukti Anda."
        : "Laporan diterima dan masuk antrean moderasi. Data akan tampil setelah diverifikasi.",
  };
}

export async function markNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  getDb()
    .prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0")
    .run(user.id);
  revalidatePath("/dashboard");
}
