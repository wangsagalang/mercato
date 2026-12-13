"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDb } from "../db";
import { requireAdmin, requireModerator } from "../auth";
import { logAudit } from "../audit";
import { daysBetween, slugify, todayWIB } from "../format";
import { evaluateAlerts } from "../queries";
import { assertSameOrigin } from "../security";
import { deleteEvidence } from "../uploads";
import type { ActionState } from "../action-state";

function freshnessFor(date: string): "fresh" | "recent" | "stale" {
  const age = daysBetween(date, todayWIB());
  return age <= 1 ? "fresh" : age <= 7 ? "recent" : "stale";
}

function revalidatePublicData() {
  revalidatePath("/");
  revalidatePath("/overview");
  revalidatePath("/prices");
  revalidatePath("/compare");
  revalidatePath("/intelligence");
  revalidatePath("/assistant");
  revalidatePath("/admin");
  revalidatePath("/admin/prices");
  revalidatePath("/admin/commodities");
  revalidatePath("/admin/markets");
  revalidatePath("/admin/sources");
}

/* ------------------------------------------------------------------ */
/* Commodities                                                         */
/* ------------------------------------------------------------------ */

const commoditySchema = z.object({
  name: z.string().trim().min(2, "Nama komoditas minimal 2 karakter.").max(80),
  category_id: z.string().min(1, "Pilih kategori."),
  unit_id: z.string().min(1, "Pilih satuan."),
  description: z.string().trim().max(300, "Deskripsi maksimal 300 karakter.").optional(),
});

export async function createCommodityAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = commoditySchema.safeParse({
    name: formData.get("name"),
    category_id: formData.get("category_id"),
    unit_id: formData.get("unit_id"),
    description: formData.get("description"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = getDb();
  const { name, category_id, unit_id, description } = parsed.data;
  const slug = slugify(name);
  if (!slug) return { error: "Nama komoditas tidak dapat dijadikan slug yang valid." };

  const exists = db.prepare("SELECT id FROM commodities WHERE slug = ?").get(slug);
  if (exists) return { error: `Komoditas dengan slug "${slug}" sudah ada.` };

  const category = db.prepare("SELECT id FROM commodity_categories WHERE id = ?").get(category_id);
  const unit = db.prepare("SELECT id FROM units WHERE id = ?").get(unit_id);
  if (!category || !unit) return { error: "Kategori atau satuan tidak ditemukan." };

  const id = randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO commodities (id, name, slug, category_id, description, image_url, default_unit_id, is_active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
  ).run(id, name, slug, category_id, description ?? null, null, unit_id, 1, now, now);

  logAudit({
    actorId: admin.id,
    action: "commodity.create",
    entityType: "commodity",
    entityId: id,
    newValues: { name, slug, category_id, unit_id },
  });

  revalidatePublicData();
  return { ok: true, message: `Komoditas "${name}" berhasil ditambahkan.` };
}

export async function toggleCommodityAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const db = getDb();
  const row = db.prepare("SELECT id, name, is_active FROM commodities WHERE id = ?").get(id) as
    | { id: string; name: string; is_active: number }
    | undefined;
  if (!row) return;

  const next = row.is_active ? 0 : 1;
  db.prepare("UPDATE commodities SET is_active = ?, updated_at = ? WHERE id = ?").run(
    next,
    new Date().toISOString(),
    id,
  );
  logAudit({
    actorId: admin.id,
    action: next ? "commodity.activate" : "commodity.deactivate",
    entityType: "commodity",
    entityId: id,
    oldValues: { is_active: row.is_active },
    newValues: { is_active: next },
  });
  revalidatePublicData();
}

/* ------------------------------------------------------------------ */
/* Markets                                                             */
/* ------------------------------------------------------------------ */

const marketSchema = z.object({
  name: z.string().trim().min(3, "Nama pasar minimal 3 karakter.").max(100),
  region_id: z.string().min(1, "Pilih wilayah."),
  address: z.string().trim().max(200).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  market_type: z.enum(["traditional", "modern", "wholesale", "other"]),
});

export async function createMarketAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const latRaw = formData.get("latitude");
  const lonRaw = formData.get("longitude");
  const parsed = marketSchema.safeParse({
    name: formData.get("name"),
    region_id: formData.get("region_id"),
    address: formData.get("address"),
    latitude: latRaw === "" || latRaw === null ? undefined : latRaw,
    longitude: lonRaw === "" || lonRaw === null ? undefined : lonRaw,
    market_type: formData.get("market_type") ?? "traditional",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = getDb();
  const slug = slugify(parsed.data.name);
  if (db.prepare("SELECT id FROM markets WHERE slug = ?").get(slug)) {
    return { error: `Pasar dengan slug "${slug}" sudah ada.` };
  }
  const region = db.prepare("SELECT id FROM regions WHERE id = ?").get(parsed.data.region_id);
  if (!region) return { error: "Wilayah tidak ditemukan." };

  const id = randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO markets (id, name, slug, region_id, address, latitude, longitude, market_type, is_active, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
  ).run(
    id,
    parsed.data.name,
    slug,
    parsed.data.region_id,
    parsed.data.address ?? null,
    parsed.data.latitude ?? null,
    parsed.data.longitude ?? null,
    parsed.data.market_type,
    1,
    now,
  );

  logAudit({
    actorId: admin.id,
    action: "market.create",
    entityType: "market",
    entityId: id,
    newValues: { name: parsed.data.name, slug, region_id: parsed.data.region_id },
  });
  revalidatePublicData();
  return { ok: true, message: `Pasar "${parsed.data.name}" berhasil ditambahkan.` };
}

export async function updateMarketAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const latRaw = formData.get("latitude");
  const lonRaw = formData.get("longitude");
  const parsed = marketSchema.safeParse({
    name: formData.get("name"),
    region_id: formData.get("region_id"),
    address: formData.get("address"),
    latitude: latRaw === "" || latRaw === null ? undefined : latRaw,
    longitude: lonRaw === "" || lonRaw === null ? undefined : lonRaw,
    market_type: formData.get("market_type") ?? "traditional",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = getDb();
  const old = db.prepare("SELECT * FROM markets WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!old) return { error: "Pasar tidak ditemukan." };

  db.prepare(
    "UPDATE markets SET name = ?, region_id = ?, address = ?, latitude = ?, longitude = ?, market_type = ? WHERE id = ?",
  ).run(
    parsed.data.name,
    parsed.data.region_id,
    parsed.data.address ?? null,
    parsed.data.latitude ?? null,
    parsed.data.longitude ?? null,
    parsed.data.market_type,
    id,
  );

  logAudit({
    actorId: admin.id,
    action: "market.update",
    entityType: "market",
    entityId: id,
    oldValues: {
      name: old.name,
      region_id: old.region_id,
      address: old.address,
      latitude: old.latitude,
      longitude: old.longitude,
      market_type: old.market_type,
    },
    newValues: parsed.data,
  });
  revalidatePublicData();
  return { ok: true, message: "Informasi pasar diperbarui." };
}

export async function toggleMarketAction(formData: FormData): Promise<void> {  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const db = getDb();
  const row = db.prepare("SELECT id, is_active FROM markets WHERE id = ?").get(id) as
    | { id: string; is_active: number }
    | undefined;
  if (!row) return;
  const next = row.is_active ? 0 : 1;
  db.prepare("UPDATE markets SET is_active = ? WHERE id = ?").run(next, id);
  logAudit({
    actorId: admin.id,
    action: next ? "market.activate" : "market.deactivate",
    entityType: "market",
    entityId: id,
    oldValues: { is_active: row.is_active },
    newValues: { is_active: next },
  });
  revalidatePublicData();
}

/* ------------------------------------------------------------------ */
/* Sources                                                             */
/* ------------------------------------------------------------------ */

const sourceSchema = z.object({
  name: z.string().trim().min(3, "Nama sumber minimal 3 karakter.").max(120),
  source_type: z.enum(["official", "community", "manual", "provider"]),
  base_url: z.string().trim().url("URL tidak valid.").optional().or(z.literal("")),
  description: z.string().trim().max(300).optional(),
  update_frequency: z.string().trim().max(60).optional(),
  terms_url: z.string().trim().url("URL ketentuan tidak valid.").optional().or(z.literal("")),
});

export async function createSourceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = sourceSchema.safeParse({
    name: formData.get("name"),
    source_type: formData.get("source_type"),
    base_url: formData.get("base_url"),
    description: formData.get("description"),
    update_frequency: formData.get("update_frequency"),
    terms_url: formData.get("terms_url"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = getDb();
  const id = randomUUID();
  db.prepare(
    "INSERT INTO data_sources (id, name, source_type, base_url, description, update_frequency, is_active, terms_url, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
  ).run(
    id,
    parsed.data.name,
    parsed.data.source_type,
    parsed.data.base_url || null,
    parsed.data.description ?? null,
    parsed.data.update_frequency ?? null,
    1,
    parsed.data.terms_url || null,
    new Date().toISOString(),
  );
  logAudit({
    actorId: admin.id,
    action: "source.create",
    entityType: "data_source",
    entityId: id,
    newValues: { name: parsed.data.name, source_type: parsed.data.source_type },
  });
  revalidatePath("/admin/sources");
  return { ok: true, message: `Sumber data "${parsed.data.name}" ditambahkan.` };
}

export async function toggleSourceAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const db = getDb();
  const row = db.prepare("SELECT id, is_active, name FROM data_sources WHERE id = ?").get(id) as
    | { id: string; is_active: number; name: string }
    | undefined;
  if (!row) return;
  const next = row.is_active ? 0 : 1;
  db.prepare("UPDATE data_sources SET is_active = ? WHERE id = ?").run(next, id);
  logAudit({
    actorId: admin.id,
    action: next ? "source.activate" : "source.deactivate",
    entityType: "data_source",
    entityId: id,
    oldValues: { is_active: row.is_active },
    newValues: { is_active: next },
  });
  revalidatePublicData();
}

export async function updateSourceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const parsed = sourceSchema.safeParse({
    name: formData.get("name"),
    source_type: formData.get("source_type"),
    base_url: formData.get("base_url"),
    description: formData.get("description"),
    update_frequency: formData.get("update_frequency"),
    terms_url: formData.get("terms_url"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = getDb();
  const old = db.prepare("SELECT * FROM data_sources WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!old) return { error: "Sumber data tidak ditemukan." };

  db.prepare(
    "UPDATE data_sources SET name = ?, source_type = ?, base_url = ?, description = ?, update_frequency = ?, terms_url = ? WHERE id = ?",
  ).run(
    parsed.data.name,
    parsed.data.source_type,
    parsed.data.base_url || null,
    parsed.data.description ?? null,
    parsed.data.update_frequency ?? null,
    parsed.data.terms_url || null,
    id,
  );
  logAudit({
    actorId: admin.id,
    action: "source.update",
    entityType: "data_source",
    entityId: id,
    oldValues: { name: old.name, source_type: old.source_type },
    newValues: parsed.data,
  });
  revalidatePublicData();
  return { ok: true, message: "Sumber data diperbarui." };
}

/* ------------------------------------------------------------------ */
/* Price observations                                                  */
/* ------------------------------------------------------------------ */

export async function updateObservationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const parsed = z
    .object({
      price: z.coerce.number().int("Harga harus bilangan bulat.").positive("Harga harus > 0."),
      observation_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
    })
    .safeParse({
      price: formData.get("price"),
      observation_date: formData.get("observation_date"),
    });

  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (reason.length < 5) return { error: "Alasan perubahan wajib diisi (min. 5 karakter)." };
  if (parsed.data.observation_date > todayWIB()) return { error: "Tanggal tidak boleh di masa depan." };

  const db = getDb();
  const old = db.prepare("SELECT * FROM price_observations WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!old) return { error: "Observasi tidak ditemukan." };

  db.prepare(
    "UPDATE price_observations SET price = ?, observation_date = ?, freshness_status = ?, updated_at = ? WHERE id = ?",
  ).run(
    parsed.data.price,
    parsed.data.observation_date,
    freshnessFor(parsed.data.observation_date),
    new Date().toISOString(),
    id,
  );

  logAudit({
    actorId: admin.id,
    action: "price.update",
    entityType: "price_observation",
    entityId: id,
    oldValues: { price: old.price, observation_date: old.observation_date },
    newValues: { price: parsed.data.price, observation_date: parsed.data.observation_date, reason },
  });

  evaluateAlerts({
    commodityId: String(old.commodity_id),
    marketId: String(old.market_id),
  });

  revalidatePublicData();
  return { ok: true, message: "Observasi diperbarui dan tercatat di audit log." };
}

export async function deleteObservationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) return { error: "Alasan penghapusan wajib diisi (min. 5 karakter)." };

  const db = getDb();
  const old = db.prepare("SELECT * FROM price_observations WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!old) return { error: "Observasi tidak ditemukan." };

  db.prepare("DELETE FROM price_observations WHERE id = ?").run(id);
  logAudit({
    actorId: admin.id,
    action: "price.delete",
    entityType: "price_observation",
    entityId: id,
    oldValues: { ...old, reason },
  });

  revalidatePublicData();
  redirect("/admin/prices?deleted=1");
}

/* ------------------------------------------------------------------ */
/* Moderation                                                          */
/* ------------------------------------------------------------------ */

export async function moderateSubmissionAction(formData: FormData): Promise<void> {
  const moderator = await requireModerator();
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const db = getDb();

  const submission = db
    .prepare(
      `SELECT cs.*, c.name AS commodity_name, m.region_id
         FROM community_submissions cs
         JOIN commodities c ON c.id = cs.commodity_id
         JOIN markets m ON m.id = cs.market_id
        WHERE cs.id = ?`,
    )
    .get(id) as
    | {
        id: string;
        user_id: string;
        commodity_id: string;
        market_id: string;
        price: number;
        unit_id: string;
        observation_date: string;
        status: string;
        evidence_url: string | null;
        commodity_name: string;
        region_id: string;
      }
    | undefined;

  if (!submission) redirect("/admin/moderation?error=Laporan%20tidak%20ditemukan");
  if (!["pending", "under_review", "flagged"].includes(submission.status)) {
    redirect("/admin/moderation?error=Laporan%20sudah%20diproses");
  }

  const now = new Date().toISOString();

  if (decision === "approve") {
    const source = db
      .prepare("SELECT id FROM data_sources WHERE source_type = 'community' AND is_active = 1 LIMIT 1")
      .get() as { id: string } | undefined;

    if (source) {
      db.prepare(
        `INSERT OR IGNORE INTO price_observations
          (id, commodity_id, market_id, region_id, price, unit_id, observation_date, collected_at,
           source_id, source_reference, verification_status, freshness_status, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      ).run(
        randomUUID(),
        submission.commodity_id,
        submission.market_id,
        submission.region_id,
        submission.price,
        submission.unit_id,
        submission.observation_date,
        now,
        source.id,
        `Laporan komunitas — diverifikasi ${moderator.full_name}`,
        "verified",
        freshnessFor(submission.observation_date),
        now,
        now,
      );
    }

    db.prepare(
      "UPDATE community_submissions SET status = 'approved', reviewed_by = ?, reviewed_at = ?, rejection_reason = NULL WHERE id = ?",
    ).run(moderator.id, now, id);

    db.prepare(
      "INSERT INTO notifications (id, user_id, title, message, notification_type, is_read, created_at) VALUES (?,?,?,?,?,?,?)",
    ).run(
      randomUUID(),
      submission.user_id,
      "Laporan harga Anda disetujui",
      `Laporan ${submission.commodity_name} tanggal ${submission.observation_date} telah diverifikasi dan masuk ke dataset publik.`,
      "submission",
      0,
      now,
    );

    logAudit({
      actorId: moderator.id,
      action: "community.approve",
      entityType: "community_submission",
      entityId: id,
      oldValues: { status: submission.status },
      newValues: { status: "approved", reason },
    });

    evaluateAlerts({
      commodityId: submission.commodity_id,
      marketId: submission.market_id,
    });

    revalidatePath("/admin/moderation");
    revalidatePath("/community");
    revalidatePublicData();
    redirect("/admin/moderation?ok=approved");
  }

  if (decision === "reject") {
    if (reason.length < 5) {
      redirect("/admin/moderation?error=Alasan%20penolakan%20wajib%20diisi");
    }
    db.prepare(
      "UPDATE community_submissions SET status = 'rejected', reviewed_by = ?, reviewed_at = ?, rejection_reason = ? WHERE id = ?",
    ).run(moderator.id, now, reason, id);
    await deleteEvidence(submission.evidence_url).catch(() => {});

    db.prepare(
      "INSERT INTO notifications (id, user_id, title, message, notification_type, is_read, created_at) VALUES (?,?,?,?,?,?,?)",
    ).run(
      randomUUID(),
      submission.user_id,
      "Laporan harga Anda ditolak",
      `Laporan ${submission.commodity_name} ditolak moderator. Alasan: ${reason}`,
      "submission",
      0,
      now,
    );

    logAudit({
      actorId: moderator.id,
      action: "community.reject",
      entityType: "community_submission",
      entityId: id,
      oldValues: { status: submission.status },
      newValues: { status: "rejected", reason },
    });

    revalidatePath("/admin/moderation");
    revalidatePath("/community");
    redirect("/admin/moderation?ok=rejected");
  }

  redirect("/admin/moderation?error=Keputusan%20tidak%20dikenali");
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export async function updateUserRoleAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "");
  const allowed = ["user", "contributor", "moderator", "admin"] as const;
  if (!allowed.includes(role as (typeof allowed)[number])) {
    redirect("/admin/users?error=Role%20tidak%20valid");
  }
  if (userId === admin.id && role !== "admin") {
    redirect("/admin/users?error=Anda%20tidak%20dapat%20menurunkan%20role%20akun%20sendiri");
  }

  const db = getDb();
  const old = db.prepare("SELECT role FROM users WHERE id = ?").get(userId) as
    | { role: string }
    | undefined;
  if (!old) redirect("/admin/users?error=Pengguna%20tidak%20ditemukan");

  db.prepare("UPDATE users SET role = ?, updated_at = ? WHERE id = ?").run(
    role,
    new Date().toISOString(),
    userId,
  );
  logAudit({
    actorId: admin.id,
    action: "user.role_update",
    entityType: "user",
    entityId: userId,
    oldValues: { role: old.role },
    newValues: { role },
  });
  revalidatePath("/admin/users");
  redirect("/admin/users?ok=role");
}

export async function toggleUserActiveAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const userId = String(formData.get("user_id") ?? "");
  if (!userId || userId === admin.id) {
    redirect("/admin/users?error=Anda%20tidak%20dapat%20menonaktifkan%20akun%20sendiri");
  }

  const db = getDb();
  const row = db.prepare("SELECT is_active, email FROM users WHERE id = ?").get(userId) as
    | { is_active: number; email: string }
    | undefined;
  if (!row) redirect("/admin/users?error=Pengguna%20tidak%20ditemukan");

  const next = row.is_active ? 0 : 1;
  db.prepare("UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?").run(
    next,
    new Date().toISOString(),
    userId,
  );
  if (!next) db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);

  logAudit({
    actorId: admin.id,
    action: next ? "user.activate" : "user.deactivate",
    entityType: "user",
    entityId: userId,
    oldValues: { is_active: row.is_active },
    newValues: { is_active: next },
  });
  revalidatePath("/admin/users");
  redirect("/admin/users?ok=status");
}
