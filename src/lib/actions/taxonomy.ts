"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "../db";
import { requireAdmin } from "../auth";
import { logAudit } from "../audit";
import { slugify } from "../format";
import { assertSameOrigin } from "../security";
import type { ActionState } from "../action-state";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(60),
  description: z.string().trim().max(200).optional(),
});

function revalidateTaxonomy() {
  revalidatePath("/admin/taxonomy");
  revalidatePath("/prices");
  revalidatePath("/admin/commodities");
  revalidatePath("/overview");
}

export async function createCategoryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const slug = slugify(parsed.data.name);
  const db = getDb();
  if (db.prepare("SELECT id FROM commodity_categories WHERE slug = ?").get(slug)) {
    return { error: `Kategori "${parsed.data.name}" sudah ada.` };
  }
  const max = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM commodity_categories").get() as {
    m: number;
  };
  const id = randomUUID();
  db.prepare(
    "INSERT INTO commodity_categories (id, name, slug, description, sort_order, created_at) VALUES (?,?,?,?,?,?)",
  ).run(id, parsed.data.name, slug, parsed.data.description ?? null, max.m + 1, new Date().toISOString());
  logAudit({
    actorId: admin.id,
    action: "category.create",
    entityType: "commodity_category",
    entityId: id,
    newValues: { name: parsed.data.name, slug },
  });
  revalidateTaxonomy();
  return { ok: true, message: `Kategori "${parsed.data.name}" ditambahkan.` };
}

export async function updateCategoryAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
  });
  if (!parsed.success) return;

  const db = getDb();
  const old = db
    .prepare("SELECT name, description, slug FROM commodity_categories WHERE id = ?")
    .get(id) as { name: string; description: string | null; slug: string } | undefined;
  if (!old) return;
  const slug = slugify(parsed.data.name);
  const conflict = db
    .prepare("SELECT id FROM commodity_categories WHERE slug = ? AND id <> ?")
    .get(slug, id);
  if (conflict) return;

  db.prepare("UPDATE commodity_categories SET name = ?, slug = ?, description = ? WHERE id = ?").run(
    parsed.data.name,
    slug,
    parsed.data.description ?? null,
    id,
  );
  logAudit({
    actorId: admin.id,
    action: "category.update",
    entityType: "commodity_category",
    entityId: id,
    oldValues: old,
    newValues: { name: parsed.data.name, description: parsed.data.description ?? null },
  });
  revalidateTaxonomy();
}

const unitSchema = z.object({
  name: z.string().trim().min(2, "Nama satuan minimal 2 karakter.").max(40),
  symbol: z.string().trim().min(1, "Simbol wajib diisi.").max(12),
  description: z.string().trim().max(160).optional(),
  conversion_group: z.string().trim().max(40).optional(),
});

export async function createUnitAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const parsed = unitSchema.safeParse({
    name: formData.get("name"),
    symbol: formData.get("symbol"),
    description: formData.get("description"),
    conversion_group: formData.get("conversion_group"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const db = getDb();
  if (db.prepare("SELECT id FROM units WHERE lower(symbol) = lower(?)").get(parsed.data.symbol)) {
    return { error: `Simbol "${parsed.data.symbol}" sudah digunakan.` };
  }
  const id = randomUUID();
  db.prepare(
    "INSERT INTO units (id, name, symbol, description, conversion_group) VALUES (?,?,?,?,?)",
  ).run(
    id,
    parsed.data.name,
    parsed.data.symbol,
    parsed.data.description ?? null,
    parsed.data.conversion_group ?? null,
  );
  logAudit({
    actorId: admin.id,
    action: "unit.create",
    entityType: "unit",
    entityId: id,
    newValues: parsed.data,
  });
  revalidateTaxonomy();
  return { ok: true, message: `Satuan "${parsed.data.name}" ditambahkan.` };
}

export async function updateUnitAction(formData: FormData): Promise<void> {
  await assertSameOrigin();
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const parsed = unitSchema.safeParse({
    name: formData.get("name"),
    symbol: formData.get("symbol"),
    description: formData.get("description"),
    conversion_group: formData.get("conversion_group"),
  });
  if (!parsed.success) return;

  const db = getDb();
  const old = db.prepare("SELECT * FROM units WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!old) return;
  const conflict = db
    .prepare("SELECT id FROM units WHERE lower(symbol) = lower(?) AND id <> ?")
    .get(parsed.data.symbol, id);
  if (conflict) return;

  db.prepare("UPDATE units SET name = ?, symbol = ?, description = ?, conversion_group = ? WHERE id = ?").run(
    parsed.data.name,
    parsed.data.symbol,
    parsed.data.description ?? null,
    parsed.data.conversion_group ?? null,
    id,
  );
  logAudit({
    actorId: admin.id,
    action: "unit.update",
    entityType: "unit",
    entityId: id,
    oldValues: old,
    newValues: parsed.data,
  });
  revalidateTaxonomy();
}
