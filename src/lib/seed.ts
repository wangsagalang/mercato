import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";
import { addDays, todayWIB, daysBetween } from "./format";
import { demoMode } from "./config";
import { passwordSchema } from "./validation";
import { CATEGORIES, COMMODITIES, MARKETS, REGIONS, SOURCES, UNITS } from "./seed-data";

const HISTORY_DAYS = 120;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rngFrom(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  }
  return mulberry32(h >>> 0);
}

function roundPrice(value: number): number {
  if (value < 3000) return Math.max(500, Math.round(value / 50) * 50);
  if (value < 15000) return Math.round(value / 50) * 50;
  return Math.round(value / 100) * 100;
}

export function seedDatabase(db: DatabaseSync) {
  const now = new Date().toISOString();
  const today = todayWIB();
  const demo = demoMode();
  const adminEmail = (process.env.MERCATO_ADMIN_EMAIL ?? "").trim().toLowerCase();
  const adminPassword = process.env.MERCATO_ADMIN_PASSWORD ?? "";
  // Fail before the 49k-row insert, not halfway through it.
  if (!demo && (!adminEmail || !passwordSchema.safeParse(adminPassword).success)) {
    throw new Error(
      "Database is empty and demo seeding is off. Set MERCATO_ADMIN_EMAIL and MERCATO_ADMIN_PASSWORD (8+ characters, letters and digits) to create the first admin.",
    );
  }

  const insertCategory = db.prepare(
    "INSERT INTO commodity_categories (id, name, slug, description, sort_order, created_at) VALUES (?,?,?,?,?,?)",
  );
  const categoryIds = new Map<string, string>();
  CATEGORIES.forEach((c, i) => {
    const id = randomUUID();
    categoryIds.set(c.slug, id);
    insertCategory.run(id, c.name, c.slug, c.description, i, now);
  });

  const insertUnit = db.prepare(
    "INSERT INTO units (id, name, symbol, description, conversion_group) VALUES (?,?,?,?,?)",
  );
  const unitIds = new Map<string, string>();
  for (const u of UNITS) {
    const id = randomUUID();
    unitIds.set(u.symbol, id);
    insertUnit.run(id, u.name, u.symbol, u.description, u.conversion_group);
  }

  const insertRegion = db.prepare(
    "INSERT INTO regions (id, name, region_type, parent_id, province_code, city_code, latitude, longitude) VALUES (?,?,?,?,?,?,?,?)",
  );
  const regionIds = new Map<string, string>();
  for (const r of REGIONS) {
    const id = randomUUID();
    regionIds.set(r.slug, id);
    insertRegion.run(id, r.name, "province", null, r.province_code, null, r.latitude, r.longitude);
  }

  const insertSource = db.prepare(
    "INSERT INTO data_sources (id, name, source_type, base_url, description, update_frequency, is_active, terms_url, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
  );
  const sourceIds = new Map<string, string>();
  for (const s of SOURCES) {
    const id = randomUUID();
    sourceIds.set(s.key, id);
    insertSource.run(id, s.name, s.source_type, s.base_url, s.description, s.update_frequency, 1, s.terms_url, now);
  }

  const insertMarket = db.prepare(
    "INSERT INTO markets (id, name, slug, region_id, address, latitude, longitude, market_type, is_active, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
  );
  const marketRows: { id: string; slug: string; regionSlug: string; lag: number; source: string }[] = [];
  for (const m of MARKETS) {
    const id = randomUUID();
    insertMarket.run(
      id,
      m.name,
      m.slug,
      regionIds.get(m.region)!,
      `${m.address}, ${m.city}`,
      m.latitude,
      m.longitude,
      "traditional",
      1,
      now,
    );
    marketRows.push({ id, slug: m.slug, regionSlug: m.region, lag: m.lag, source: m.source });
  }

  const insertCommodity = db.prepare(
    "INSERT INTO commodities (id, name, slug, category_id, description, image_url, default_unit_id, is_active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
  );
  const commodityRows: { id: string; slug: string }[] = [];
  for (const c of COMMODITIES) {
    const id = randomUUID();
    insertCommodity.run(
      id,
      c.name,
      c.slug,
      categoryIds.get(c.category)!,
      c.description,
      null,
      unitIds.get(c.unit)!,
      1,
      now,
      now,
    );
    commodityRows.push({ id, slug: c.slug });
  }

  const insertObservation = db.prepare(
    `INSERT OR IGNORE INTO price_observations
      (id, commodity_id, market_id, region_id, price, unit_id, observation_date, collected_at, source_id,
       source_reference, verification_status, freshness_status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  );

  db.exec("BEGIN");
  try {
    for (const commodity of COMMODITIES) {
      const commodityId = commodityRows.find((c) => c.slug === commodity.slug)!.id;
      const unitId = unitIds.get(commodity.unit)!;

      for (let mi = 0; mi < marketRows.length; mi++) {
        const market = marketRows[mi];
        const rng = rngFrom(`${commodity.slug}:${market.slug}`);
        const region = REGIONS.find((r) => r.slug === market.regionSlug)!;
        const sourceKey = market.source;
        const sourceId = sourceIds.get(sourceKey)!;
        const regionId = regionIds.get(market.regionSlug)!;
        const endDay = addDays(today, -market.lag);

        let walk = 1;
        let spill = 1;
        const offset = 0.96 + rng() * 0.08;

        for (let dayIndex = 0; dayIndex < HISTORY_DAYS; dayIndex++) {
          const date = addDays(endDay, -(HISTORY_DAYS - 1 - dayIndex));
          if (daysBetween(date, today) < 0) continue;

          // Weekend market activity dip
          const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
          const weekend = dow === 0 ? 0.995 : 1;

          // Mean-reverting random walk
          const shock = (rng() - 0.5) * commodity.volatility * 1.1;
          walk = walk * (1 + shock) + (1 - walk) * 0.04;
          walk = Math.min(1.22, Math.max(0.82, walk));

          // Rare one-day anomaly
          if (rng() < 0.0035) spill = 1 + (rng() > 0.5 ? 1 : -1) * (0.04 + rng() * 0.05);
          else spill = spill * 0.55 + 0.45;

          const trend = 1 + commodity.drift * (dayIndex / HISTORY_DAYS);
          const recentProgress = Math.max(0, (dayIndex - (HISTORY_DAYS - 15)) / 15) * commodity.shock;
          const price = roundPrice(
            commodity.base *
              region.multiplier *
              offset *
              walk *
              spill *
              weekend *
              trend *
              (1 + recentProgress),
          );

          // Occasional missing report days (but always keep the latest day)
          if (dayIndex < HISTORY_DAYS - 1 && (rng() < 0.035 || (dow === 0 && mi % 3 === 0))) continue;

          const collectedAt = new Date(
            `${date}T0${2 + (mi % 2)}:${String(5 + Math.floor(rng() * 50)).padStart(2, "0")}:00.000Z`,
          ).toISOString();
          const age = daysBetween(date, today);
          const freshness = age <= 1 ? "fresh" : age <= 7 ? "recent" : "stale";
          const reference =
            sourceKey === "komunitas"
              ? "Laporan komunitas terverifikasi moderator"
              : sourceKey === "admin"
                ? "Entri manual admin"
                : `${region.name} — ${market.slug.replace(/-/g, " ")}`;

          insertObservation.run(
            randomUUID(),
            commodityId,
            market.id,
            regionId,
            price,
            unitId,
            date,
            collectedAt,
            sourceId,
            reference,
            "verified",
            freshness,
            collectedAt,
            collectedAt,
          );
        }
      }
    }

    // Demo accounts ship with a known password, so they only seed when demo
    // mode is on. Production gets one admin bootstrapped from env.
    const insertUser = db.prepare(
      "INSERT INTO users (id, full_name, email, password_hash, role, avatar_url, is_active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)",
    );
    const demoId = demo ? randomUUID() : null;
    let moderatorId = "";
    if (demoId) {
      const adminId = randomUUID();
      moderatorId = randomUUID();
      insertUser.run(adminId, "Admin MERCATO", "admin@mercato.id", hashPassword("Mercato123!"), "admin", null, 1, now, now);
      insertUser.run(demoId, "Rani Prameswari", "demo@mercato.id", hashPassword("Mercato123!"), "user", null, 1, now, now);
      insertUser.run(moderatorId, "Bagas Moderator", "moderator@mercato.id", hashPassword("Mercato123!"), "moderator", null, 1, now, now);
    } else {
      insertUser.run(randomUUID(), "Admin MERCATO", adminEmail, hashPassword(adminPassword), "admin", null, 1, now, now);
    }

    if (demoId) {
      const insertWatch = db.prepare(
        "INSERT OR IGNORE INTO watchlists (id, user_id, commodity_id, market_id, created_at) VALUES (?,?,?,?,?)",
      );
      const pickCommodity = (slug: string) => commodityRows.find((c) => c.slug === slug)!.id;
      const pickMarket = (slug: string) => marketRows.find((m) => m.slug === slug)!.id;
      insertWatch.run(randomUUID(), demoId, pickCommodity("cabai-rawit-merah"), pickMarket("pasar-induk-kramat-jati"), now);
      insertWatch.run(randomUUID(), demoId, pickCommodity("beras-premium"), pickMarket("pasar-induk-caringin"), now);
      insertWatch.run(randomUUID(), demoId, pickCommodity("telur-ayam"), pickMarket("pasar-johar"), now);

      db.prepare(
        "INSERT INTO price_alerts (id, user_id, commodity_id, market_id, condition_type, threshold_value, is_active, last_triggered_at, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
      ).run(
        randomUUID(),
        demoId,
        pickCommodity("cabai-rawit-merah"),
        pickMarket("pasar-induk-kramat-jati"),
        "above",
        75000,
        1,
        null,
        now,
      );

      const insertSubmission = db.prepare(
        `INSERT INTO community_submissions
          (id, user_id, commodity_id, market_id, price, unit_id, observation_date, evidence_url, notes,
           status, reviewed_by, reviewed_at, rejection_reason, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      );
      const submissionSeed = [
        { commodity: "cabai-rawit-merah", market: "pasar-induk-kramat-jati", price: 61500, status: "pending", notes: "Harga naik menjelang akhir pekan, pedagang menyebut pasokan berkurang." },
        { commodity: "bawang-merah", market: "pasar-ciroyom", price: 37500, status: "pending", notes: "Harga bawang merah dari pedagang grosir, kemasan 10 kg." },
        { commodity: "telur-ayam", market: "pasar-johar", price: 28200, status: "under_review", notes: "Harga telur per kilogram di blok B." },
        { commodity: "tomat-merah", market: "pasar-kreneng", price: 11800, status: "approved", notes: "Panen lokal sedang melimpah.", reviewed: true },
        { commodity: "beras-medium", market: "pasar-segiri", price: 14400, status: "rejected", notes: "Harga terasa terlalu rendah.", reviewed: true, reason: "Harga tidak sesuai dengan observasi pasar resmi pada tanggal yang sama." },
      ] as const;
      submissionSeed.forEach((s, i) => {
        insertSubmission.run(
          randomUUID(),
          demoId,
          pickCommodity(s.commodity),
          pickMarket(s.market),
          s.price,
          unitIds.get(COMMODITIES.find((c) => c.slug === s.commodity)!.unit)!,
          addDays(today, -i),
          null,
          s.notes,
          s.status,
          "reviewed" in s && s.reviewed ? moderatorId : null,
          "reviewed" in s && s.reviewed ? now : null,
          "reason" in s ? s.reason : null,
          now,
        );
      });

      const insertNotification = db.prepare(
        "INSERT INTO notifications (id, user_id, title, message, notification_type, is_read, created_at) VALUES (?,?,?,?,?,?,?)",
      );
      insertNotification.run(
        randomUUID(),
        demoId,
        "Cabai rawit naik 6,2% dalam sepekan",
        "Harga rata-rata cabai rawit merah di watchlist Anda bergerak naik. Buka detail untuk melihat perbandingan pasar.",
        "alert",
        0,
        now,
      );
      insertNotification.run(
        randomUUID(),
        demoId,
        "Laporan harga Anda disetujui",
        "Laporan tomat merah di Pasar Kreneng telah diverifikasi moderator dan masuk ke dataset publik.",
        "submission",
        1,
        now,
      );
    }

    const insertAudit = db.prepare(
      "INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, old_values, new_values, created_at) VALUES (?,?,?,?,?,?,?,?)",
    );
    insertAudit.run(randomUUID(), null, "seed.initial_dataset", "system", null, null, JSON.stringify({ commodities: COMMODITIES.length, markets: MARKETS.length, history_days: HISTORY_DAYS }), now);

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
