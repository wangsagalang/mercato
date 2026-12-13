"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { getDb } from "../db";
import { requireAdmin } from "../auth";
import { logAudit } from "../audit";
import { daysBetween, todayWIB } from "../format";
import { normalizeHeaders, parseCsv, parseDateId, parsePriceId } from "../csv";
import { evaluateAlerts } from "../queries";
import type { ActionState } from "../action-state";

interface ImportError {
  line: number;
  message: string;
}

function freshnessFor(date: string): "fresh" | "recent" | "stale" {
  const age = daysBetween(date, todayWIB());
  return age <= 1 ? "fresh" : age <= 7 ? "recent" : "stale";
}

export async function importCsvAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();

  const file = formData.get("file");
  let text = String(formData.get("csv_text") ?? "");
  if (file instanceof File && file.size > 0) {
    if (file.size > 4 * 1024 * 1024) {
      return { error: "Ukuran file maksimal 4 MB." };
    }
    text = await file.text();
  }
  if (!text.trim()) {
    return { error: "Tidak ada data. Unggah file CSV atau tempel isi CSV." };
  }

  const parsed = parseCsv(text);
  const headers = normalizeHeaders(parsed.headers);
  const required = ["commodity", "market", "price", "date"];
  const missing = required.filter((h) => !headers.includes(h));
  if (missing.length) {
    return {
      error: `Header wajib tidak ditemukan: ${missing.join(", ")}. Gunakan format: commodity,market,price,unit,date,source,reference.`,
    };
  }
  if (!parsed.records.length) {
    return { error: "File CSV tidak memiliki baris data." };
  }
  if (parsed.records.length > 5000) {
    return { error: "Maksimal 5.000 baris per impor. Pecah file menjadi beberapa bagian." };
  }

  const db = getDb();
  const commodities = db
    .prepare(
      `SELECT c.id, c.slug, c.name, c.default_unit_id, u.symbol AS unit_symbol, u.name AS unit_name
         FROM commodities c JOIN units u ON u.id = c.default_unit_id`,
    )
    .all() as {
    id: string;
    slug: string;
    name: string;
    default_unit_id: string;
    unit_symbol: string;
    unit_name: string;
  }[];
  const markets = db.prepare("SELECT id, slug, name, region_id FROM markets").all() as {
    id: string;
    slug: string;
    name: string;
    region_id: string;
  }[];
  const units = db.prepare("SELECT id, symbol, name FROM units").all() as {
    id: string;
    symbol: string;
    name: string;
  }[];
  const sources = db.prepare("SELECT id, name, source_type FROM data_sources").all() as {
    id: string;
    name: string;
    source_type: string;
  }[];

  const key = (v: string) => v.trim().toLowerCase();
  const commodityBySlug = new Map(commodities.map((c) => [key(c.slug), c]));
  const commodityByName = new Map(commodities.map((c) => [key(c.name), c]));
  const marketBySlug = new Map(markets.map((m) => [key(m.slug), m]));
  const marketByName = new Map(markets.map((m) => [key(m.name), m]));
  const unitByKey = new Map<string, (typeof units)[number]>();
  for (const u of units) {
    unitByKey.set(key(u.symbol), u);
    unitByKey.set(key(u.name), u);
  }
  const sourceByName = new Map(sources.map((s) => [key(s.name), s]));
  const defaultSource = sources.find((s) => s.source_type === "manual") ?? sources[0];

  const errors: ImportError[] = [];
  const insert = db.prepare(
    `INSERT OR IGNORE INTO price_observations
      (id, commodity_id, market_id, region_id, price, unit_id, observation_date, collected_at,
       source_id, source_reference, verification_status, freshness_status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  );

  let inserted = 0;
  let duplicates = 0;
  const touched = new Set<string>();
  const today = todayWIB();

  db.exec("BEGIN");
  try {
    parsed.records.forEach((record, index) => {
      const line = record.line || index + 2;
      if (errors.length >= 25) return;
      if (record.values.length !== headers.length) {
        errors.push({ line, message: `Jumlah kolom ${record.values.length}, seharusnya ${headers.length}.` });
        return;
      }
      const raw = Object.fromEntries(headers.map((h, i) => [h, record.values[i] ?? ""]));
      const commodity = commodityBySlug.get(key(raw.commodity)) ?? commodityByName.get(key(raw.commodity));
      if (!commodity) {
        errors.push({ line, message: `Komoditas "${raw.commodity}" tidak ditemukan.` });
        return;
      }
      const market = marketBySlug.get(key(raw.market)) ?? marketByName.get(key(raw.market));
      if (!market) {
        errors.push({ line, message: `Pasar "${raw.market}" tidak ditemukan.` });
        return;
      }
      const price = parsePriceId(raw.price);
      if (price === null || price <= 0 || price > 50_000_000) {
        errors.push({ line, message: `Harga "${raw.price}" tidak valid.` });
        return;
      }
      const date = parseDateId(raw.date);
      if (!date) {
        errors.push({ line, message: `Tanggal "${raw.date}" tidak valid (gunakan YYYY-MM-DD).` });
        return;
      }
      if (date > today) {
        errors.push({ line, message: "Tanggal tidak boleh di masa depan." });
        return;
      }
      if (date < "2000-01-01") {
        errors.push({ line, message: "Tanggal terlalu lama untuk diimpor." });
        return;
      }
      let unitId = commodity.default_unit_id;
      if (raw.unit) {
        const unit = unitByKey.get(key(raw.unit));
        if (!unit) {
          errors.push({ line, message: `Satuan "${raw.unit}" tidak dikenal.` });
          return;
        }
        if (unit.id !== commodity.default_unit_id) {
          errors.push({
            line,
            message: `Satuan "${unit.symbol}" tidak sesuai untuk ${commodity.name} (gunakan ${commodity.unit_symbol}).`,
          });
          return;
        }
        unitId = unit.id;
      }
      const source = raw.source ? sourceByName.get(key(raw.source)) ?? defaultSource : defaultSource;
      const now = new Date().toISOString();
      const result = insert.run(
        randomUUID(),
        commodity.id,
        market.id,
        market.region_id,
        price,
        unitId,
        date,
        now,
        source.id,
        raw.reference || `Import CSV oleh ${admin.full_name}`,
        "verified",
        freshnessFor(date),
        now,
        now,
      );
      if (result.changes > 0) {
        inserted += 1;
        touched.add(`${commodity.id}|${market.id}`);
      } else {
        duplicates += 1;
      }
    });

    logAudit({
      actorId: admin.id,
      action: "price.import",
      entityType: "price_observation",
      entityId: null,
      newValues: {
        rows: parsed.records.length,
        inserted,
        duplicates,
        rejected: errors.length,
        file: file instanceof File ? file.name : "pasted-text",
      },
    });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    return { error: `Impor gagal dan dibatalkan: ${(error as Error).message}` };
  }

  revalidatePath("/admin/prices");
  revalidatePath("/admin");
  revalidatePath("/overview");
  revalidatePath("/prices");
  revalidatePath("/compare");
  revalidatePath("/intelligence");

  let alertCount = 0;
  for (const pair of Array.from(touched).slice(0, 100)) {
    const [commodityId, marketId] = pair.split("|");
    alertCount += evaluateAlerts({ commodityId, marketId });
  }

  const summary = `${inserted} baris diimpor, ${duplicates} duplikat dilewati, ${errors.length} baris ditolak.${alertCount > 0 ? ` ${alertCount} peringatan harga terpicu.` : ""}`;
  return {
    ok: inserted > 0 && errors.length === 0,
    message: summary,
    errors: errors.map((e) => `Baris ${e.line}: ${e.message}`),
    error:
      inserted === 0
        ? "Tidak ada baris yang berhasil diimpor. Periksa kesalahan berikut."
        : undefined,
  };
}
