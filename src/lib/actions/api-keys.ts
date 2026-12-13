"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "../db";
import { requireAdmin } from "../auth";
import { sha256 } from "../password";
import { logAudit } from "../audit";
import { assertSameOrigin } from "../security";
import type { ActionState } from "../action-state";

export interface ApiKeyState extends ActionState {
  secret?: string;
}

export async function createApiKeyAction(
  _prev: ApiKeyState,
  formData: FormData,
): Promise<ApiKeyState> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const parsed = z
    .object({ name: z.string().trim().min(3, "Nama key minimal 3 karakter.").max(60) })
    .safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const raw = `mk_live_${randomBytes(24).toString("base64url")}`;
  const id = randomUUID();
  getDb()
    .prepare(
      "INSERT INTO api_keys (id, name, key_prefix, key_hash, is_active, created_by, created_at) VALUES (?,?,?,?,?,?,?)",
    )
    .run(id, parsed.data.name, raw.slice(0, 14), sha256(raw), 1, admin.id, new Date().toISOString());

  logAudit({
    actorId: admin.id,
    action: "api_key.create",
    entityType: "api_key",
    entityId: id,
    newValues: { name: parsed.data.name, prefix: raw.slice(0, 14) },
  });

  revalidatePath("/admin/api-keys");
  return {
    ok: true,
    message: "API key dibuat. Salin sekarang — nilai lengkap tidak ditampilkan lagi.",
    secret: raw,
  };
}

export async function toggleApiKeyAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const db = getDb();
  const row = db.prepare("SELECT id, is_active FROM api_keys WHERE id = ?").get(id) as
    | { id: string; is_active: number }
    | undefined;
  if (!row) return;
  db.prepare("UPDATE api_keys SET is_active = ? WHERE id = ?").run(row.is_active ? 0 : 1, id);
  logAudit({
    actorId: admin.id,
    action: row.is_active ? "api_key.revoke" : "api_key.activate",
    entityType: "api_key",
    entityId: id,
  });
  revalidatePath("/admin/api-keys");
}
