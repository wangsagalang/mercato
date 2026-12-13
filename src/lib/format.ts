import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";

export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Today's date in Asia/Jakarta as YYYY-MM-DD. */
export function todayWIB(): string {
  return new Date(Date.now() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00.000Z`);
  const b = Date.parse(`${to}T00:00:00.000Z`);
  return Math.round((b - a) / 86_400_000);
}

export function formatIDR(value: number | null | undefined, opts?: { compact?: boolean }): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (opts?.compact && value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  }
  if (opts?.compact && value >= 10_000) {
    return `Rp ${Math.round(value / 1000)} rb`;
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits).replace(".", ",")}%`;
}

export function formatDate(date: string | null | undefined, pattern = "d MMM yyyy"): string {
  if (!date) return "—";
  try {
    return format(parseISO(date), pattern, { locale: localeId });
  } catch {
    return date;
  }
}

export function formatDateTime(date: string | null | undefined): string {
  if (!date) return "—";
  try {
    const d = new Date(date);
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(d);
  } catch {
    return date;
  }
}

export function relativeDate(date: string | null | undefined): string {
  if (!date) return "—";
  try {
    return formatDistanceToNowStrict(new Date(date), { addSuffix: true, locale: localeId });
  } catch {
    return date;
  }
}

export function freshnessLabel(observationDate: string, today = todayWIB()): {
  label: string;
  tone: "fresh" | "recent" | "stale";
  days: number;
} {
  const days = Math.max(0, daysBetween(observationDate, today));
  if (days <= 1) return { label: "Hari ini", tone: "fresh", days };
  if (days <= 3) return { label: `${days} hari lalu`, tone: "recent", days };
  if (days <= 7) return { label: `${days} hari lalu`, tone: "recent", days };
  return { label: `${days} hari lalu`, tone: "stale", days };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}
