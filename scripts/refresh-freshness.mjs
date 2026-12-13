import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "mercato.db");
if (!fs.existsSync(file)) {
  console.error("Database tidak ditemukan. Jalankan aplikasi sekali untuk membuat seed.");
  process.exit(1);
}

const wib = new Date(Date.now() + 7 * 3600 * 1000);
const today = wib.toISOString().slice(0, 10);
const minus = (days) => {
  const date = new Date(`${today}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

const db = new DatabaseSync(file);
const result = db
  .prepare(
    `UPDATE price_observations
        SET freshness_status = CASE
          WHEN observation_date >= ? THEN 'fresh'
          WHEN observation_date >= ? THEN 'recent'
          ELSE 'stale'
        END`,
  )
  .run(minus(1), minus(7));
console.log(`Freshness diperbarui untuk ${result.changes} observasi (acuan ${today}).`);
db.close();
