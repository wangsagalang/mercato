export interface CsvRecord {
  line: number;
  values: string[];
}

export interface ParsedCsv {
  headers: string[];
  records: CsvRecord[];
  delimiter: string;
}

export function parseCsv(text: string): ParsedCsv {
  const clean = text.replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/)[0] ?? "";
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  const commas = (firstLine.match(/,/g) ?? []).length;
  const delimiter = semicolons > commas ? ";" : ",";

  const headers: string[] = [];
  const records: CsvRecord[] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  let line = 1;
  let recordLine = 1;
  let sawAny = false;

  const pushField = () => {
    row.push(field.trim());
    field = "";
  };

  const pushRow = () => {
    pushField();
    if (row.some((value) => value.length > 0)) {
      if (!headers.length) {
        headers.push(...row.map((h) => h.trim().toLowerCase()));
        recordLine = line;
      } else {
        records.push({ line: recordLine, values: row });
      }
    }
    row = [];
    recordLine = line + 1;
  };

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];

    if (inQuotes) {
      if (char === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (char === "\n") line++;
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      sawAny = true;
      continue;
    }
    if (char === delimiter) {
      pushField();
      sawAny = true;
      continue;
    }
    if (char === "\r") continue;
    if (char === "\n") {
      pushRow();
      line++;
      continue;
    }
    field += char;
    sawAny = true;
  }

  if (sawAny || field.length) pushRow();

  return { headers, records, delimiter };
}

const HEADER_ALIASES: Record<string, string> = {
  komoditas: "commodity",
  commodity: "commodity",
  pasar: "market",
  market: "market",
  harga: "price",
  price: "price",
  satuan: "unit",
  unit: "unit",
  tanggal: "date",
  date: "date",
  sumber: "source",
  source: "source",
  referensi: "reference",
  reference: "reference",
};

export function normalizeHeaders(headers: string[]): string[] {
  return headers.map((h) => HEADER_ALIASES[h.trim().toLowerCase()] ?? h.trim().toLowerCase());
}

export function parsePriceId(raw: string): number | null {
  let value = raw.replace(/rp/gi, "").replace(/\s/g, "");
  if (!value) return null;
  if (/^-?\d{1,3}(\.\d{3})+$/.test(value)) value = value.replace(/\./g, "");
  else if (/^-?\d{1,3}(,\d{3})+$/.test(value)) value = value.replace(/,/g, "");
  else value = value.replace(/,/g, ".");
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed);
}

export function parseDateId(raw: string): string | null {
  const value = raw.trim();
  let year: string;
  let month: string;
  let day: string;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (isoMatch) {
    [, year, month, day] = isoMatch;
  } else {
    const alt = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value);
    if (!alt) return null;
    day = alt[1].padStart(2, "0");
    month = alt[2].padStart(2, "0");
    year = alt[3];
  }

  const iso = `${year}-${month}-${day}`;
  const date = new Date(`${iso}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  if (date.toISOString().slice(0, 10) !== iso) return null;
  return iso;
}

export const CSV_TEMPLATE = `commodity,market,price,unit,date,source,reference
beras-premium,pasar-induk-kramat-jati,15800,kg,2026-01-15,Panel Harga Pangan — Badan Pangan Nasional,Import contoh
cabai-rawit-merah,pasar-johar,58200,kg,2026-01-15,PIHPS — Bank Indonesia,Import contoh
`;
