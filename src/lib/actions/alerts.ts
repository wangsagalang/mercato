"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDb } from "../db";
import { getCurrentUser } from "../auth";
import { logAudit } from "../audit";
import { evaluateAlerts } from "../queries";
import { assertSameOrigin, checkRateLimit, rateLimitMessage } from "../security";
import type { ActionState } from "../action-state";

const alertSchema = z.object({
  commodity_id: z.string().min(1, "Pilih komoditas."),
  market_id: z.string().optional(),
  condition_type: z.enum(["above", "below", "change_pct"]),
  threshold_value: z.coerce
    .number({ message: "Ambang harus berupa angka." })
    .positive("Ambang harus lebih dari 0.")
    .max(100_000_000, "Ambang terlalu besar."),
});

export async function createPriceAlertAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertSameOrigin();
  const user = await getCurrentUser();
  if (!user) return { error: "Masuk terlebih dahulu untuk membuat peringatan harga." };

  const throttle = checkRateLimit(`alert:${user.id}`, 10, 60 * 60 * 1000);
  if (!throttle.ok) return { error: rateLimitMessage(throttle.retryAfterSeconds) };

  const parsed = alertSchema.safeParse({
    commodity_id: formData.get("commodity_id"),
    market_id: formData.get("market_id") || undefined,
    condition_type: formData.get("condition_type"),
    threshold_value: formData.get("threshold_value"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = getDb();
  const commodity = db
    .prepare("SELECT id, default_unit_id FROM commodities WHERE id = ? AND is_active = 1")
    .get(parsed.data.commodity_id) as { id: string; default_unit_id: string } | undefined;
  if (!commodity) return { error: "Komoditas tidak ditemukan." };

  const marketId = parsed.data.market_id ?? null;
  if (marketId) {
    const market = db.prepare("SELECT id FROM markets WHERE id = ? AND is_active = 1").get(marketId);
    if (!market) return { error: "Pasar tidak ditemukan." };
  }

  const count = db
    .prepare("SELECT COUNT(*) AS c FROM price_alerts WHERE user_id = ?")
    .get(user.id) as { c: number };
  if (count.c >= 20) return { error: "Batas 20 peringatan per akun telah tercapai." };

  const id = randomUUID();
  db.prepare(
    "INSERT INTO price_alerts (id, user_id, commodity_id, market_id, condition_type, threshold_value, is_active, last_triggered_at, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
  ).run(
    id,
    user.id,
    parsed.data.commodity_id,
    marketId,
    parsed.data.condition_type,
    parsed.data.threshold_value,
    1,
    null,
    new Date().toISOString(),
  );

  // Evaluate immediately so the user gets feedback if the condition already holds.
  const triggered = evaluateAlerts({ commodityId: parsed.data.commodity_id, marketId });

  logAudit({
    actorId: user.id,
    action: "alert.create",
    entityType: "price_alert",
    entityId: id,
    newValues: { ...parsed.data, marketId },
  });

  revalidatePath("/alerts");
  revalidatePath("/dashboard");
  if (formData.get("redirect_to")) {
    const target = String(formData.get("redirect_to"));
    if (target.startsWith("/")) revalidatePath(target);
  }

  return {
    ok: true,
    message: triggered
      ? "Peringatan dibuat dan kondisinya sudah terpenuhi. Cek notifikasi Anda."
      : "Peringatan harga dibuat. Anda akan menerima notifikasi in-app saat kondisi terpenuhi.",
  };
}

export async function togglePriceAlertAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const user = await getCurrentUser();
  if (!user) return;
  const id = String(formData.get("id") ?? "");
  const db = getDb();
  const alert = db
    .prepare("SELECT id, is_active FROM price_alerts WHERE id = ? AND user_id = ?")
    .get(id, user.id) as { id: string; is_active: number } | undefined;
  if (!alert) return;
  const desiredRaw = formData.get("active");
  const target =
    desiredRaw === "1" ? 1 : desiredRaw === "0" ? 0 : alert.is_active ? 0 : 1;
  if (target === alert.is_active) return;
  db.prepare("UPDATE price_alerts SET is_active = ? WHERE id = ?").run(target, id);
  revalidatePath("/alerts");
  revalidatePath("/dashboard");
}

export async function deletePriceAlertAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const user = await getCurrentUser();
  if (!user) return;
  const id = String(formData.get("id") ?? "");
  getDb().prepare("DELETE FROM price_alerts WHERE id = ? AND user_id = ?").run(id, user.id);
  logAudit({
    actorId: user.id,
    action: "alert.delete",
    entityType: "price_alert",
    entityId: id,
  });
  revalidatePath("/alerts");
  revalidatePath("/dashboard");
}
