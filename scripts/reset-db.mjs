import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "mercato.db");
if (!fs.existsSync(file)) {
  console.log("Tidak ada database untuk direset.");
  process.exit(0);
}

try {
  const db = new DatabaseSync(file);
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all();
  db.exec("PRAGMA foreign_keys = OFF;");
  for (const table of tables) {
    db.exec(`DROP TABLE IF EXISTS "${table.name}"`);
  }
  db.close();
  console.log("Semua tabel dihapus. Hentikan lalu jalankan ulang dev server untuk membuat schema dan seed baru.");
} catch (error) {
  console.error(
    "Reset gagal. Pastikan dev server dihentikan terlebih dahulu, lalu jalankan ulang perintah ini.",
  );
  console.error(error.message);
  process.exit(1);
}
