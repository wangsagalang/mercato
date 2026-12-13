import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { SCHEMA } from "./schema";
import { seedDatabase } from "./seed";
import { addDays, todayWIB } from "./format";
import { readOnlyMode } from "./config";

const globalForDb = globalThis as unknown as {
  __mercatoDb?: DatabaseSync;
};

export function dbPath(): string {
  if (process.env.DATABASE_PATH) return process.env.DATABASE_PATH;
  const file = readOnlyMode() ? "demo.db" : "mercato.db";
  return path.join(process.cwd(), "data", file);
}

/**
 * Freshness is derived from the observation date, not frozen at insert time.
 * This keeps admin health metrics honest as the dataset ages.
 */
export function refreshDataFreshness(db: DatabaseSync): number {
  const today = todayWIB();
  const fresh = addDays(today, -1);
  const recent = addDays(today, -7);
  const result = db
    .prepare(
      `UPDATE price_observations
          SET freshness_status = CASE
            WHEN observation_date >= ? THEN 'fresh'
            WHEN observation_date >= ? THEN 'recent'
            ELSE 'stale'
          END`,
    )
    .run(fresh, recent);
  return Number(result.changes ?? 0);
}

function createDb(): DatabaseSync {
  const file = dbPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);

  // Lightweight forward migration for existing local databases.
  const userColumns = db.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  if (!userColumns.some((column) => column.name === "is_active")) {
    db.exec("ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1");
  }

  const count = db.prepare("SELECT COUNT(*) AS c FROM commodities").get() as { c: number };
  if (!count.c) {
    seedDatabase(db);
  }
  refreshDataFreshness(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__mercatoDb) {
    if (readOnlyMode()) {
      const file = dbPath();
      if (!fs.existsSync(file)) {
        throw new Error(`Demo database not found at ${file}. Set DATABASE_PATH to the bundled demo DB.`);
      }
      globalForDb.__mercatoDb = new DatabaseSync(file, { readOnly: true });
    } else {
      globalForDb.__mercatoDb = createDb();
    }
  }
  return globalForDb.__mercatoDb;
}

export function resetDb(): void {
  globalForDb.__mercatoDb?.close();
  globalForDb.__mercatoDb = undefined;
  for (const suffix of ["", "-wal", "-shm"]) {
    const file = `${dbPath()}${suffix}`;
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
}
