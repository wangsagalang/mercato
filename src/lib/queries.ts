import "server-only";
import { cache } from "react";
import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { addDays, daysBetween, median, stdDev, todayWIB } from "./format";
import type {
  Category,
  Commodity,
  CommoditySnapshot,
  LatestPrice,
  Market,
  PriceStats,
  Region,
  Unit,
  User,
} from "./types";

type SqlParam = string | number | null;

function all<T>(sql: string, ...params: SqlParam[]): T[] {
  const rows = getDb().prepare(sql).all(...params) as T[];
  return rows.map((row) => ({ ...(row as object) }) as T);
}

function one<T>(sql: string, ...params: SqlParam[]): T | undefined {
  const row = getDb().prepare(sql).get(...params) as T | undefined;
  return row ? ({ ...(row as object) } as T) : undefined;
}

/* ------------------------------------------------------------------ */
/* Reference data                                                      */
/* ------------------------------------------------------------------ */

export const getCommodities = cache((): Commodity[] => {
  return all<Commodity>(
    `SELECT c.id, c.name, c.slug, c.description, c.category_id,
            cat.name AS category_name, cat.slug AS category_slug,
            c.default_unit_id AS unit_id, u.symbol AS unit_symbol,
            c.is_active, c.updated_at
       FROM commodities c
       JOIN commodity_categories cat ON cat.id = c.category_id
       JOIN units u ON u.id = c.default_unit_id
      WHERE c.is_active = 1
      ORDER BY cat.sort_order, c.name`,
  );
});

export const getCategories = cache((): Category[] => {
  return all<Category>(
    "SELECT id, name, slug, description, sort_order FROM commodity_categories ORDER BY sort_order, name",
  );
});

export const getUnits = cache((): Unit[] => {
  return all<Unit>("SELECT id, name, symbol, description, conversion_group FROM units ORDER BY name");
});

export const getRegions = cache((): Region[] => {
  return all<Region>(
    "SELECT id, name, region_type, latitude, longitude, province_code FROM regions ORDER BY name",
  );
});

export const getMarkets = cache((regionId?: string): Market[] => {
  const base = `SELECT m.id, m.name, m.slug, m.region_id, r.name AS region_name, m.address,
                       m.latitude, m.longitude, m.market_type, m.is_active
                  FROM markets m JOIN regions r ON r.id = m.region_id`;
  if (regionId) {
    return all<Market>(`${base} WHERE m.region_id = ? ORDER BY r.name, m.name`, regionId);
  }
  return all<Market>(`${base} ORDER BY r.name, m.name`);
});

export const getSources = cache(() => {
  return all<{
    id: string;
    name: string;
    source_type: string;
    base_url: string | null;
    description: string | null;
    update_frequency: string | null;
    is_active: number;
    terms_url: string | null;
    created_at: string;
  }>("SELECT * FROM data_sources ORDER BY source_type, name");
});

export const getCommodityBySlug = cache((slug: string): Commodity | undefined => {
  return one<Commodity>(
    `SELECT c.id, c.name, c.slug, c.description, c.category_id,
            cat.name AS category_name, cat.slug AS category_slug,
            c.default_unit_id AS unit_id, u.symbol AS unit_symbol,
            c.is_active, c.updated_at
       FROM commodities c
       JOIN commodity_categories cat ON cat.id = c.category_id
       JOIN units u ON u.id = c.default_unit_id
      WHERE c.slug = ? AND c.is_active = 1`,
    slug,
  );
});

/* ------------------------------------------------------------------ */
/* Summary & snapshots                                                 */
/* ------------------------------------------------------------------ */

export const getSummary = cache(() => {
  const today = todayWIB();
  const row = one<{
    commodity_count: number;
    market_count: number;
    region_count: number;
    source_count: number;
    observation_count: number;
    today_count: number;
    latest_date: string | null;
  }>(
    `SELECT
      (SELECT COUNT(*) FROM commodities WHERE is_active = 1) AS commodity_count,
      (SELECT COUNT(*) FROM markets WHERE is_active = 1) AS market_count,
      (SELECT COUNT(*) FROM regions) AS region_count,
      (SELECT COUNT(*) FROM data_sources WHERE is_active = 1) AS source_count,
      (SELECT COUNT(*) FROM price_observations) AS observation_count,
      (SELECT COUNT(*) FROM price_observations WHERE observation_date = ?) AS today_count,
      (SELECT MAX(observation_date) FROM price_observations) AS latest_date`,
    today,
  );
  return row!;
});

/**
 * National snapshot per commodity from the latest verified observation in
 * each market, plus the price ~7 days earlier. Executed as a single query
 * with window functions and correlated lookups instead of loading 45 days
 * of raw rows into memory.
 */
export const getCommoditySnapshots = cache((): CommoditySnapshot[] => {
  const rows = all<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    category_id: string;
    category_name: string;
    category_slug: string;
    unit_id: string;
    unit_symbol: string;
    is_active: number;
    updated_at: string;
    latest_avg: number | null;
    latest_min: number | null;
    latest_max: number | null;
    market_count: number;
    previous_avg: number | null;
    last_observed_at: string | null;
    source_names: string | null;
  }>(
    `WITH ranked AS (
       SELECT o.commodity_id, o.market_id, o.price, o.observation_date, o.collected_at, o.source_id,
              ROW_NUMBER() OVER (
                PARTITION BY o.commodity_id, o.market_id
                ORDER BY o.observation_date DESC, o.collected_at DESC
              ) AS rn
         FROM price_observations o
        WHERE o.verification_status = 'verified'
     ),
     latest AS (SELECT * FROM ranked WHERE rn = 1),
     prev AS (
       SELECT l.commodity_id, l.market_id,
              (SELECT o2.price
                 FROM price_observations o2
                WHERE o2.commodity_id = l.commodity_id
                  AND o2.market_id = l.market_id
                  AND o2.verification_status = 'verified'
                  AND o2.observation_date <= date(l.observation_date, '-7 day')
                ORDER BY o2.observation_date DESC
                LIMIT 1) AS prev_price
         FROM latest l
     ),
     agg AS (
       SELECT l.commodity_id,
              AVG(l.price) AS latest_avg,
              MIN(l.price) AS latest_min,
              MAX(l.price) AS latest_max,
              COUNT(*) AS market_count,
              AVG(p.prev_price) AS previous_avg,
              MAX(l.collected_at) AS last_observed_at
         FROM latest l
         LEFT JOIN prev p ON p.commodity_id = l.commodity_id AND p.market_id = l.market_id
        GROUP BY l.commodity_id
     ),
     src AS (
       SELECT l.commodity_id, GROUP_CONCAT(DISTINCT s.name) AS source_names
         FROM latest l
         JOIN data_sources s ON s.id = l.source_id
        GROUP BY l.commodity_id
     )
     SELECT c.id, c.name, c.slug, c.description, c.category_id,
            cat.name AS category_name, cat.slug AS category_slug,
            c.default_unit_id AS unit_id, u.symbol AS unit_symbol,
            c.is_active, c.updated_at,
            agg.latest_avg, agg.latest_min, agg.latest_max,
            COALESCE(agg.market_count, 0) AS market_count,
            agg.previous_avg, agg.last_observed_at,
            COALESCE(src.source_names, '') AS source_names
       FROM commodities c
       JOIN commodity_categories cat ON cat.id = c.category_id
       JOIN units u ON u.id = c.default_unit_id
       LEFT JOIN agg ON agg.commodity_id = c.id
       LEFT JOIN src ON src.commodity_id = c.id
      WHERE c.is_active = 1
      ORDER BY cat.sort_order, c.name`,
  );

  return rows.map((row) => {
    const changeAbs =
      row.latest_avg !== null && row.previous_avg !== null
        ? row.latest_avg - row.previous_avg
        : null;
    const changePct =
      changeAbs !== null && row.previous_avg ? (changeAbs / row.previous_avg) * 100 : null;
    return {
      ...row,
      latest_avg: row.latest_avg,
      previous_avg: row.previous_avg,
      change_abs: changeAbs,
      change_pct: changePct,
      source_names: row.source_names ?? "",
    } satisfies CommoditySnapshot;
  });
});

export const getCommoditySnapshot = cache((slug: string): CommoditySnapshot | undefined => {
  return getCommoditySnapshots().find((c) => c.slug === slug);
});

/* ------------------------------------------------------------------ */
/* Time series & statistics                                            */
/* ------------------------------------------------------------------ */

export interface SeriesPoint {
  date: string;
  price: number;
  markets: number;
}

export const getCommoditySeries = cache(
  (commodityId: string, days = 30, marketId?: string): SeriesPoint[] => {
    const start = addDays(todayWIB(), -(days - 1));
    const params: SqlParam[] = [commodityId, start];
    let marketClause = "";
    if (marketId) {
      marketClause = "AND o.market_id = ?";
      params.push(marketId);
    }
    return all<SeriesPoint>(
      `SELECT o.observation_date AS date, ROUND(AVG(o.price), 0) AS price, COUNT(*) AS markets
         FROM price_observations o
        WHERE o.commodity_id = ? AND o.observation_date >= ?
          AND o.verification_status = 'verified' ${marketClause}
        GROUP BY o.observation_date
        ORDER BY o.observation_date`,
      ...params,
    );
  },
);

export function computeStats(series: SeriesPoint[]): PriceStats | null {
  if (!series.length) return null;
  const prices = series.map((p) => p.price);
  const latest = prices[prices.length - 1];
  const previous = prices.length > 1 ? prices[prices.length - 2] : latest;
  const changeAbs = latest - previous;
  const changePct = previous ? (changeAbs / previous) * 100 : 0;
  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    if (prices[i - 1] > 0) returns.push(((prices[i] - prices[i - 1]) / prices[i - 1]) * 100);
  }
  return {
    average: prices.reduce((a, b) => a + b, 0) / prices.length,
    min: Math.min(...prices),
    max: Math.max(...prices),
    latest,
    previous,
    changePct,
    changeAbs,
    volatility: stdDev(returns),
    observations: prices.length,
    periodDays: series.length,
  };
}

export const getCommodityStats = cache((commodityId: string, days = 30, marketId?: string) => {
  return computeStats(getCommoditySeries(commodityId, days, marketId));
});

/* ------------------------------------------------------------------ */
/* Market level                                                        */
/* ------------------------------------------------------------------ */

export const getCommodityMarketLatest = cache((commodityId: string): LatestPrice[] => {
  return all<LatestPrice>(
    `WITH ranked AS (
       SELECT o.id, o.market_id, o.region_id, o.price, o.observation_date, o.collected_at,
              o.verification_status, s.name AS source_name, s.source_type,
              ROW_NUMBER() OVER (PARTITION BY o.market_id ORDER BY o.observation_date DESC, o.collected_at DESC) AS rn
         FROM price_observations o
         JOIN data_sources s ON s.id = o.source_id
        WHERE o.commodity_id = ? AND o.verification_status = 'verified'
     )
     SELECT r.market_id, m.name AS market_name, r.region_id, reg.name AS region_name,
            r.price, r.observation_date, r.collected_at, r.source_name, r.source_type,
            r.verification_status
       FROM ranked r
       JOIN markets m ON m.id = r.market_id
       JOIN regions reg ON reg.id = r.region_id
      WHERE r.rn = 1
      ORDER BY r.price DESC`,
    commodityId,
  );
});

export interface MarketLatestRow extends LatestPrice {
  commodity_id: string;
}

/** Latest verified observation for every commodity/market pair in one query. */
export const getAllMarketLatest = cache((): MarketLatestRow[] => {
  return all<MarketLatestRow>(
    `WITH ranked AS (
       SELECT o.commodity_id, o.market_id, o.region_id, o.price, o.observation_date,
              o.collected_at, o.verification_status, o.source_id,
              ROW_NUMBER() OVER (
                PARTITION BY o.commodity_id, o.market_id
                ORDER BY o.observation_date DESC, o.collected_at DESC
              ) AS rn
         FROM price_observations o
        WHERE o.verification_status = 'verified'
     )
     SELECT r.commodity_id, r.market_id, m.name AS market_name, r.region_id,
            reg.name AS region_name, r.price, r.observation_date, r.collected_at,
            s.name AS source_name, s.source_type, r.verification_status
       FROM ranked r
       JOIN markets m ON m.id = r.market_id
       JOIN regions reg ON reg.id = r.region_id
       JOIN data_sources s ON s.id = r.source_id
      WHERE r.rn = 1
      ORDER BY r.commodity_id, r.price DESC`,
  );
});

export interface DailySeriesRow extends SeriesPoint {
  commodity_id: string;
}

/** Daily national average for every commodity in one query. */
export const getAllDailySeries = cache((days = 60): DailySeriesRow[] => {
  const start = addDays(todayWIB(), -(days - 1));
  return all<DailySeriesRow>(
    `SELECT commodity_id, observation_date AS date, ROUND(AVG(price), 0) AS price,
            COUNT(*) AS markets
       FROM price_observations
      WHERE observation_date >= ? AND verification_status = 'verified'
      GROUP BY commodity_id, observation_date
      ORDER BY commodity_id, observation_date`,
    start,
  );
});

export interface MarketSeriesRow {
  market_id: string;
  market_name: string;
  date: string;
  price: number;
}

export const getCommoditySeriesByMarket = cache(
  (commodityId: string, days = 30): MarketSeriesRow[] => {
    const start = addDays(todayWIB(), -(days - 1));
    return all<MarketSeriesRow>(
      `SELECT o.market_id, m.name AS market_name, o.observation_date AS date, o.price
         FROM price_observations o
         JOIN markets m ON m.id = o.market_id
        WHERE o.commodity_id = ? AND o.observation_date >= ?
          AND o.verification_status = 'verified'
        ORDER BY o.observation_date`,
      commodityId,
      start,
    );
  },
);

export interface MarketTrend {
  market_id: string;
  market_name: string;
  region_name: string;
  latest: number;
  previous: number | null;
  change_pct: number | null;
  observation_date: string;
  source_name: string;
  market_count?: number;
}

export const getMarketTrends = cache((days = 30): MarketTrend[] => {
  const rows = all<{
    market_id: string;
    market_name: string;
    region_name: string;
    observation_date: string;
    price: number;
    commodity_id: string;
    source_name: string;
  }>(
    `SELECT o.market_id, m.name AS market_name, r.name AS region_name,
            o.observation_date, o.price, o.commodity_id, s.name AS source_name
       FROM price_observations o
       JOIN markets m ON m.id = o.market_id
       JOIN regions r ON r.id = m.region_id
       JOIN data_sources s ON s.id = o.source_id
      WHERE o.observation_date >= ? AND o.verification_status = 'verified'
      ORDER BY o.market_id, o.observation_date`,
    addDays(todayWIB(), -days),
  );

  const grouped = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = grouped.get(row.market_id) ?? [];
    list.push(row);
    grouped.set(row.market_id, list);
  }

  return Array.from(grouped.values())
    .map((list) => {
      const latest = list[list.length - 1];
      const cutoff = addDays(latest.observation_date, -7);
      let previous: (typeof list)[number] | undefined;
      for (const row of list) if (row.observation_date <= cutoff) previous = row;
      return {
        market_id: latest.market_id,
        market_name: latest.market_name,
        region_name: latest.region_name,
        latest: latest.price,
        previous: previous?.price ?? null,
        change_pct: previous?.price ? ((latest.price - previous.price) / previous.price) * 100 : null,
        observation_date: latest.observation_date,
        source_name: latest.source_name,
      };
    })
    .filter((m) => m.previous !== null)
    .sort((a, b) => (b.change_pct ?? 0) - (a.change_pct ?? 0));
});

export const getRegionalLatest = cache((commodityId: string) => {
  const rows = getCommodityMarketLatest(commodityId);
  const grouped = new Map<string, { region_id: string; region_name: string; prices: number[]; markets: number }>();
  for (const row of rows) {
    const current = grouped.get(row.region_id) ?? {
      region_id: row.region_id,
      region_name: row.region_name,
      prices: [],
      markets: 0,
    };
    current.prices.push(row.price);
    current.markets += 1;
    grouped.set(row.region_id, current);
  }
  return Array.from(grouped.values())
    .map((g) => ({
      region_id: g.region_id,
      region_name: g.region_name,
      average: g.prices.reduce((a, b) => a + b, 0) / g.prices.length,
      min: Math.min(...g.prices),
      max: Math.max(...g.prices),
      markets: g.markets,
    }))
    .sort((a, b) => b.average - a.average);
});

/* ------------------------------------------------------------------ */
/* Comparison                                                          */
/* ------------------------------------------------------------------ */

export interface ComparisonResult {
  commodity: Commodity;
  markets: LatestPrice[];
  lowest: LatestPrice | null;
  highest: LatestPrice | null;
  average: number;
  medianPrice: number;
  spread: number;
  spreadPct: number;
}

export const getComparison = cache(
  (commodityId: string, marketIds?: string[]): ComparisonResult | null => {
    const commodity = getCommodities().find((c) => c.id === commodityId);
    if (!commodity) return null;
    let markets = getCommodityMarketLatest(commodityId);
    if (marketIds?.length) markets = markets.filter((m) => marketIds.includes(m.market_id));
    if (!markets.length) {
      return {
        commodity,
        markets,
        lowest: null,
        highest: null,
        average: 0,
        medianPrice: 0,
        spread: 0,
        spreadPct: 0,
      };
    }
    const prices = markets.map((m) => m.price);
    const average = prices.reduce((a, b) => a + b, 0) / prices.length;
    const medianPrice = median(prices);
    const lowest = markets[markets.length - 1];
    const highest = markets[0];
    return {
      commodity,
      markets,
      lowest,
      highest,
      average,
      medianPrice,
      spread: highest.price - lowest.price,
      spreadPct: lowest.price ? ((highest.price - lowest.price) / lowest.price) * 100 : 0,
    };
  },
);

/* ------------------------------------------------------------------ */
/* Highlights & anomalies                                              */
/* ------------------------------------------------------------------ */

export interface Anomaly {
  commodity_id: string;
  commodity_name: string;
  slug: string;
  date: string;
  price: number;
  change_pct: number;
  z_score: number;
  direction: "up" | "down";
  unit: string;
}

export const getAnomalies = cache((limit = 6): Anomaly[] => {
  const commodities = getCommodities();
  const byCommodity = new Map<string, SeriesPoint[]>();
  for (const row of getAllDailySeries(60)) {
    const list = byCommodity.get(row.commodity_id) ?? [];
    list.push({ date: row.date, price: row.price, markets: row.markets });
    byCommodity.set(row.commodity_id, list);
  }

  const results: Anomaly[] = [];
  for (const commodity of commodities) {
    const series = byCommodity.get(commodity.id) ?? [];
    if (series.length < 15) continue;
    const returns: number[] = [];
    for (let i = 1; i < series.length; i++) {
      const prev = series[i - 1].price;
      if (prev > 0) returns.push(((series[i].price - prev) / prev) * 100);
    }
    if (returns.length < 10) continue;
    const last = returns[returns.length - 1];
    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const sd = stdDev(returns);
    if (sd <= 0.05) continue;
    const z = (last - mean) / sd;
    if (Math.abs(z) >= 2) {
      const point = series[series.length - 1];
      results.push({
        commodity_id: commodity.id,
        commodity_name: commodity.name,
        slug: commodity.slug,
        date: point.date,
        price: point.price,
        change_pct: last,
        z_score: z,
        direction: last >= 0 ? "up" : "down",
        unit: commodity.unit_symbol,
      });
    }
  }
  return results.sort((a, b) => Math.abs(b.z_score) - Math.abs(a.z_score)).slice(0, limit);
});

export interface HighlightSet {
  gainers: CommoditySnapshot[];
  losers: CommoditySnapshot[];
  stable: CommoditySnapshot[];
  anomalies: Anomaly[];
}

export const getHighlights = cache((): HighlightSet => {
  const withChange = getCommoditySnapshots().filter((c) => c.change_pct !== null);
  const sorted = [...withChange].sort((a, b) => (b.change_pct ?? 0) - (a.change_pct ?? 0));
  const stable = [...withChange]
    .filter((c) => Math.abs(c.change_pct ?? 0) < 0.6)
    .sort((a, b) => Math.abs(a.change_pct ?? 0) - Math.abs(b.change_pct ?? 0));
  return {
    gainers: sorted.slice(0, 3),
    losers: sorted.slice(-3).reverse(),
    stable: stable.slice(0, 3),
    anomalies: getAnomalies(4),
  };
});

/* ------------------------------------------------------------------ */
/* Latest observations                                                 */
/* ------------------------------------------------------------------ */

export interface ObservationRow {
  id: string;
  commodity_id: string;
  commodity_name: string;
  commodity_slug: string;
  unit_symbol: string;
  market_id: string;
  market_name: string;
  region_name: string;
  price: number;
  observation_date: string;
  collected_at: string;
  source_id: string;
  source_name: string;
  source_type: string;
  verification_status: string;
  source_reference: string | null;
}

export const getRecentObservations = cache((limit = 8): ObservationRow[] => {
  return all<ObservationRow>(
    `SELECT o.id, o.commodity_id, c.name AS commodity_name, c.slug AS commodity_slug,
            u.symbol AS unit_symbol, o.market_id, m.name AS market_name, r.name AS region_name,
            o.price, o.observation_date, o.collected_at, o.source_id, s.name AS source_name,
            s.source_type, o.verification_status, o.source_reference
       FROM price_observations o
       JOIN commodities c ON c.id = o.commodity_id
       JOIN units u ON u.id = o.unit_id
       JOIN markets m ON m.id = o.market_id
       JOIN regions r ON r.id = o.region_id
       JOIN data_sources s ON s.id = o.source_id
      WHERE o.verification_status = 'verified'
      ORDER BY o.observation_date DESC, o.collected_at DESC
      LIMIT ?`,
    limit,
  );
});

/* ------------------------------------------------------------------ */
/* Watchlist, notifications, submissions                               */
/* ------------------------------------------------------------------ */

export interface WatchlistRow {
  id: string;
  commodity_id: string;
  commodity_name: string;
  commodity_slug: string;
  category_slug: string | null;
  unit_symbol: string;
  market_id: string;
  market_name: string;
  region_name: string;
  latest_price: number | null;
  observation_date: string | null;
  change_pct: number | null;
  source_name: string | null;
}

export const getWatchlist = cache((userId: string): WatchlistRow[] => {
  return all<WatchlistRow>(
    `SELECT w.id, w.commodity_id, c.name AS commodity_name, c.slug AS commodity_slug,
            cat.slug AS category_slug,
            u.symbol AS unit_symbol, w.market_id, m.name AS market_name, r.name AS region_name,
            NULL AS latest_price, NULL AS observation_date, NULL AS change_pct, NULL AS source_name
       FROM watchlists w
       JOIN commodities c ON c.id = w.commodity_id
       JOIN commodity_categories cat ON cat.id = c.category_id
       JOIN units u ON u.id = c.default_unit_id
       JOIN markets m ON m.id = w.market_id
       JOIN regions r ON r.id = m.region_id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC`,
    userId,
  );
});

export const getWatchlistDetailed = cache((userId: string): WatchlistRow[] => {
  return all<WatchlistRow>(
    `WITH ranked AS (
       SELECT o.commodity_id, o.market_id, o.price, o.observation_date, o.collected_at, o.source_id,
              ROW_NUMBER() OVER (
                PARTITION BY o.commodity_id, o.market_id
                ORDER BY o.observation_date DESC, o.collected_at DESC
              ) AS rn
         FROM price_observations o
        WHERE o.verification_status = 'verified'
     ),
     latest AS (SELECT * FROM ranked WHERE rn = 1),
     prev AS (
       SELECT l.commodity_id, l.market_id,
              (SELECT o2.price FROM price_observations o2
                WHERE o2.commodity_id = l.commodity_id
                  AND o2.market_id = l.market_id
                  AND o2.verification_status = 'verified'
                  AND o2.observation_date <= date(l.observation_date, '-7 day')
                ORDER BY o2.observation_date DESC LIMIT 1) AS prev_price
         FROM latest l
     )
     SELECT w.id, w.commodity_id, c.name AS commodity_name, c.slug AS commodity_slug,
            cat.slug AS category_slug, u.symbol AS unit_symbol,
            w.market_id, m.name AS market_name, r.name AS region_name,
            l.price AS latest_price, l.observation_date, s.name AS source_name,
            CASE WHEN p.prev_price > 0
                 THEN ((l.price - p.prev_price) * 100.0 / p.prev_price)
                 ELSE NULL END AS change_pct
       FROM watchlists w
       JOIN commodities c ON c.id = w.commodity_id
       JOIN commodity_categories cat ON cat.id = c.category_id
       JOIN units u ON u.id = c.default_unit_id
       JOIN markets m ON m.id = w.market_id
       JOIN regions r ON r.id = m.region_id
       LEFT JOIN latest l ON l.commodity_id = w.commodity_id AND l.market_id = w.market_id
       LEFT JOIN data_sources s ON s.id = l.source_id
       LEFT JOIN prev p ON p.commodity_id = w.commodity_id AND p.market_id = w.market_id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC`,
    userId,
  );
});

export const getNotifications = cache((userId: string) => {
  return all<{
    id: string;
    title: string;
    message: string;
    notification_type: string;
    is_read: number;
    created_at: string;
  }>(
    "SELECT id, title, message, notification_type, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20",
    userId,
  );
});

export interface SubmissionRow {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  commodity_id: string;
  commodity_name: string;
  commodity_slug: string;
  market_id: string;
  market_name: string;
  region_name: string;
  price: number;
  unit_symbol: string;
  unit_id: string;
  observation_date: string;
  evidence_url: string | null;
  notes: string | null;
  status: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  reviewer_name: string | null;
}

export const getSubmissions = cache((status?: string): SubmissionRow[] => {
  const params: SqlParam[] = [];
  let clause = "";
  if (status) {
    clause = "WHERE cs.status = ?";
    params.push(status);
  }
  return all<SubmissionRow>(
    `SELECT cs.id, cs.user_id, u.full_name AS user_name, u.email AS user_email,
            cs.commodity_id, c.name AS commodity_name, c.slug AS commodity_slug,
            cs.market_id, m.name AS market_name, r.name AS region_name,
            cs.price, un.symbol AS unit_symbol, cs.unit_id, cs.observation_date,
            cs.evidence_url, cs.notes, cs.status, cs.reviewed_at, cs.rejection_reason,
            cs.created_at, rev.full_name AS reviewer_name
       FROM community_submissions cs
       JOIN users u ON u.id = cs.user_id
       JOIN commodities c ON c.id = cs.commodity_id
       JOIN markets m ON m.id = cs.market_id
       JOIN regions r ON r.id = m.region_id
       JOIN units un ON un.id = cs.unit_id
       LEFT JOIN users rev ON rev.id = cs.reviewed_by
       ${clause}
      ORDER BY cs.created_at DESC`,
    ...params,
  );
});

export const getSubmissionStats = cache(() => {
  return one<{ pending: number; approved: number; rejected: number; total: number }>(
    `SELECT
       SUM(CASE WHEN status IN ('pending','under_review') THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
       SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
       COUNT(*) AS total
     FROM community_submissions`,
  )!;
});

export const getMySubmissions = cache((userId: string) => {
  return all<SubmissionRow>(
    `SELECT cs.id, cs.user_id, u.full_name AS user_name, u.email AS user_email,
            cs.commodity_id, c.name AS commodity_name, c.slug AS commodity_slug,
            cs.market_id, m.name AS market_name, r.name AS region_name,
            cs.price, un.symbol AS unit_symbol, cs.unit_id, cs.observation_date,
            cs.evidence_url, cs.notes, cs.status, cs.reviewed_at, cs.rejection_reason,
            cs.created_at, rev.full_name AS reviewer_name
       FROM community_submissions cs
       JOIN users u ON u.id = cs.user_id
       JOIN commodities c ON c.id = cs.commodity_id
       JOIN markets m ON m.id = cs.market_id
       JOIN regions r ON r.id = m.region_id
       JOIN units un ON un.id = cs.unit_id
       LEFT JOIN users rev ON rev.id = cs.reviewed_by
      WHERE cs.user_id = ?
      ORDER BY cs.created_at DESC`,
    userId,
  );
});

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */

export const getUsers = cache((): User[] => {
  return all<User>(
    "SELECT id, full_name, email, role, avatar_url, is_active, created_at FROM users ORDER BY created_at",
  );
});

export const getAdminStats = cache(() => {
  const summary = getSummary();
  const submissions = getSubmissionStats();
  const users = one<{ c: number }>("SELECT COUNT(*) AS c FROM users")!;
  const sources = one<{ c: number }>("SELECT COUNT(*) AS c FROM data_sources WHERE is_active = 1")!;
  const stale = one<{ c: number }>(
    "SELECT COUNT(*) AS c FROM price_observations WHERE observation_date < ?",
    addDays(todayWIB(), -7),
  )!;
  const lastImport = one<{ created_at: string }>(
    "SELECT created_at FROM audit_logs WHERE action LIKE '%import%' ORDER BY created_at DESC LIMIT 1",
  );
  return {
    ...summary,
    pendingSubmissions: submissions.pending,
    users: users.c,
    activeSources: sources.c,
    staleRecords: stale.c,
    lastImportAt: lastImport?.created_at ?? null,
  };
});

export const getAuditLogs = cache((limit = 30) => {
  return all<{
    id: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    old_values: string | null;
    new_values: string | null;
    created_at: string;
    actor_name: string | null;
  }>(
    `SELECT a.id, a.action, a.entity_type, a.entity_id, a.old_values, a.new_values,
            a.created_at, u.full_name AS actor_name
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_id
      ORDER BY a.created_at DESC
      LIMIT ?`,
    limit,
  );
});

export interface AdminObservationFilters {
  commoditySlug?: string;
  marketId?: string;
  sourceId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export function getObservations(filters: AdminObservationFilters = {}) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, filters.pageSize ?? 25);
  const clauses: string[] = [];
  const params: SqlParam[] = [];

  if (filters.commoditySlug) {
    clauses.push("c.slug = ?");
    params.push(filters.commoditySlug);
  }
  if (filters.marketId) {
    clauses.push("o.market_id = ?");
    params.push(filters.marketId);
  }
  if (filters.sourceId) {
    clauses.push("o.source_id = ?");
    params.push(filters.sourceId);
  }
  if (filters.from) {
    clauses.push("o.observation_date >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    clauses.push("o.observation_date <= ?");
    params.push(filters.to);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

  const countRow = one<{ c: number }>(
    `SELECT COUNT(*) AS c
       FROM price_observations o
       JOIN commodities c ON c.id = o.commodity_id
       JOIN markets m ON m.id = o.market_id
       JOIN data_sources s ON s.id = o.source_id
       ${where}`,
    ...params,
  )!;

  const rows = all<ObservationRow & { unit_id: string; market_is_active: number }>(
    `SELECT o.id, o.commodity_id, c.name AS commodity_name, c.slug AS commodity_slug,
            u.symbol AS unit_symbol, o.unit_id, o.market_id, m.name AS market_name,
            r.name AS region_name, o.price, o.observation_date, o.collected_at,
            o.source_id, s.name AS source_name, s.source_type, o.verification_status,
            o.source_reference
       FROM price_observations o
       JOIN commodities c ON c.id = o.commodity_id
       JOIN units u ON u.id = o.unit_id
       JOIN markets m ON m.id = o.market_id
       JOIN regions r ON r.id = o.region_id
       JOIN data_sources s ON s.id = o.source_id
       ${where}
      ORDER BY o.observation_date DESC, o.collected_at DESC
      LIMIT ? OFFSET ?`,
    ...params,
    pageSize,
    (page - 1) * pageSize,
  );

  return { rows, total: countRow.c, page, pageSize };
}

export const getAllCommoditiesAdmin = cache(() => {
  return all<Commodity & { observation_count: number }>(
    `SELECT c.id, c.name, c.slug, c.description, c.category_id, cat.name AS category_name,
            cat.slug AS category_slug, c.default_unit_id AS unit_id, u.symbol AS unit_symbol,
            c.is_active, c.updated_at,
            (SELECT COUNT(*) FROM price_observations o WHERE o.commodity_id = c.id) AS observation_count
       FROM commodities c
       JOIN commodity_categories cat ON cat.id = c.category_id
       JOIN units u ON u.id = c.default_unit_id
      ORDER BY cat.sort_order, c.name`,
  );
});

export const getAllMarketsAdmin = cache(() => {
  return all<Market & { observation_count: number }>(
    `SELECT m.id, m.name, m.slug, m.region_id, r.name AS region_name, m.address,
            m.latitude, m.longitude, m.market_type, m.is_active,
            (SELECT COUNT(*) FROM price_observations o WHERE o.market_id = m.id) AS observation_count
       FROM markets m
       JOIN regions r ON r.id = m.region_id
      ORDER BY r.name, m.name`,
  );
});

export const getObservationById = cache((id: string) => {
  return one<ObservationRow & { unit_id: string }>(
    `SELECT o.id, o.commodity_id, c.name AS commodity_name, c.slug AS commodity_slug,
            u.symbol AS unit_symbol, o.unit_id, o.market_id, m.name AS market_name,
            r.name AS region_name, o.price, o.observation_date, o.collected_at,
            o.source_id, s.name AS source_name, s.source_type, o.verification_status,
            o.source_reference
       FROM price_observations o
       JOIN commodities c ON c.id = o.commodity_id
       JOIN units u ON u.id = o.unit_id
       JOIN markets m ON m.id = o.market_id
       JOIN regions r ON r.id = o.region_id
       JOIN data_sources s ON s.id = o.source_id
      WHERE o.id = ?`,
    id,
  );
});

export const getSearchableCommodities = cache((): { id: string; name: string; slug: string; unit_symbol: string }[] => {
  return getCommodities().map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    unit_symbol: c.unit_symbol,
  }));
});

/* ------------------------------------------------------------------ */
/* Pipeline health                                                     */
/* ------------------------------------------------------------------ */

export const getSourceHealth = cache(() => {
  const staleCutoff = addDays(todayWIB(), -7);
  return all<{
    id: string;
    name: string;
    source_type: string;
    is_active: number;
    update_frequency: string | null;
    record_count: number;
    latest_date: string | null;
    last_collected_at: string | null;
    stale_count: number;
  }>(
    `SELECT s.id, s.name, s.source_type, s.is_active, s.update_frequency,
            COUNT(o.id) AS record_count,
            MAX(o.observation_date) AS latest_date,
            MAX(o.collected_at) AS last_collected_at,
            SUM(CASE WHEN o.observation_date < ? THEN 1 ELSE 0 END) AS stale_count
       FROM data_sources s
       LEFT JOIN price_observations o ON o.source_id = s.id
      GROUP BY s.id
      ORDER BY record_count DESC`,
    staleCutoff,
  );
});

export const getFreshnessBreakdown = cache(() => {
  const today = todayWIB();
  return all<{ freshness_status: string; count: number }>(
    `SELECT CASE
              WHEN observation_date >= ? THEN 'fresh'
              WHEN observation_date >= ? THEN 'recent'
              ELSE 'stale'
            END AS freshness_status,
            COUNT(*) AS count
       FROM price_observations
      GROUP BY freshness_status`,
    addDays(today, -1),
    addDays(today, -7),
  );
});

export const getDailyVolume = cache((days = 14) => {
  return all<{ observation_date: string; count: number }>(
    `SELECT observation_date, COUNT(*) AS count
       FROM price_observations
      WHERE observation_date >= ?
      GROUP BY observation_date
      ORDER BY observation_date DESC`,
    addDays(todayWIB(), -(days - 1)),
  );
});

export const getRecentImports = cache((limit = 6) => {
  return all<{
    id: string;
    actor_name: string | null;
    new_values: string | null;
    created_at: string;
  }>(
    `SELECT a.id, u.full_name AS actor_name, a.new_values, a.created_at
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_id
      WHERE a.action = 'price.import'
      ORDER BY a.created_at DESC
      LIMIT ?`,
    limit,
  );
});

/* ------------------------------------------------------------------ */
/* Alerts                                                              */
/* ------------------------------------------------------------------ */

export interface AlertTriggerInput {
  commodityId: string;
  marketId: string | null;
}

/**
 * Evaluates price alerts after new/changed data. Only notifies when the
 * condition is true and the alert has not fired in the last 24 hours.
 */
export function evaluateAlerts(input: AlertTriggerInput): number {
  const db = getDb();
  const alerts = db
    .prepare(
      `SELECT a.id, a.user_id, a.condition_type, a.threshold_value, a.last_triggered_at,
              c.name AS commodity_name, u.symbol AS unit_symbol
         FROM price_alerts a
         JOIN commodities c ON c.id = a.commodity_id
         JOIN units u ON u.id = c.default_unit_id
        WHERE a.is_active = 1 AND a.commodity_id = ?
          AND (a.market_id IS NULL OR a.market_id = ?)`,
    )
    .all(input.commodityId, input.marketId) as {
    id: string;
    user_id: string;
    condition_type: "above" | "below" | "change_pct";
    threshold_value: number;
    last_triggered_at: string | null;
    commodity_name: string;
    unit_symbol: string;
  }[];

  const latestSql = `SELECT price, observation_date FROM price_observations
      WHERE commodity_id = ? AND verification_status = 'verified'
        AND (? IS NULL OR market_id = ?)
      ORDER BY observation_date DESC, collected_at DESC LIMIT 1`;
  const previousSql = `SELECT price FROM price_observations
      WHERE commodity_id = ? AND verification_status = 'verified'
        AND (? IS NULL OR market_id = ?)
        AND observation_date <= date(?, '-7 day')
      ORDER BY observation_date DESC LIMIT 1`;

  let triggered = 0;
  for (const alert of alerts) {
    if (
      alert.last_triggered_at &&
      Date.now() - Date.parse(alert.last_triggered_at) < 24 * 60 * 60 * 1000
    ) {
      continue;
    }
    const latest = db.prepare(latestSql).get(input.commodityId, input.marketId, input.marketId) as
      | { price: number; observation_date: string }
      | undefined;
    if (!latest) continue;

    let conditionMet = false;
    let detail = "";
    if (alert.condition_type === "above") {
      conditionMet = latest.price >= alert.threshold_value;
      detail = `harga ${latest.price} melewati batas atas ${alert.threshold_value}`;
    } else if (alert.condition_type === "below") {
      conditionMet = latest.price <= alert.threshold_value;
      detail = `harga ${latest.price} melewati batas bawah ${alert.threshold_value}`;
    } else {
      const previous = db
        .prepare(previousSql)
        .get(input.commodityId, input.marketId, input.marketId, latest.observation_date) as
        | { price: number }
        | undefined;
      if (previous?.price) {
        const change = Math.abs(((latest.price - previous.price) / previous.price) * 100);
        conditionMet = change >= alert.threshold_value;
        detail = `perubahan ${change.toFixed(1)}% dalam 7 hari melewati ambang ${alert.threshold_value}%`;
      }
    }

    if (!conditionMet) continue;
    const now = new Date().toISOString();
    db.prepare(
      "INSERT INTO notifications (id, user_id, title, message, notification_type, is_read, created_at) VALUES (?,?,?,?,?,?,?)",
    ).run(
      randomUUID(),
      alert.user_id,
      `Peringatan harga: ${alert.commodity_name}`,
      `${alert.commodity_name} — ${detail} per ${alert.unit_symbol}.`,
      "alert",
      0,
      now,
    );
    db.prepare("UPDATE price_alerts SET last_triggered_at = ? WHERE id = ?").run(now, alert.id);
    triggered += 1;
  }
  return triggered;
}

export const getConversations = cache((userId: string, limit = 8) => {
  return all<{ id: string; title: string; created_at: string; updated_at: string; message_count: number }>(
    `SELECT c.id, c.title, c.created_at, c.updated_at,
            (SELECT COUNT(*) FROM ai_messages m WHERE m.conversation_id = c.id) AS message_count
       FROM ai_conversations c
      WHERE c.user_id = ?
      ORDER BY c.updated_at DESC
      LIMIT ?`,
    userId,
    limit,
  );
});

export const getConversation = cache((conversationId: string, userId: string) => {
  const conversation = one<{ id: string; title: string; created_at: string; updated_at: string }>(
    "SELECT id, title, created_at, updated_at FROM ai_conversations WHERE id = ? AND user_id = ?",
    conversationId,
    userId,
  );
  if (!conversation) return null;
  const messages = all<{
    id: string;
    role: string;
    content: string;
    source_references: string | null;
    created_at: string;
  }>(
    "SELECT id, role, content, source_references, created_at FROM ai_messages WHERE conversation_id = ? ORDER BY created_at",
    conversationId,
  );
  return { conversation, messages };
});

/* ------------------------------------------------------------------ */
/* Account, alerts & contribution                                      */
/* ------------------------------------------------------------------ */

export const getDataHealth = cache(() => {
  const summary = getSummary();
  const today = todayWIB();
  const daysOld = summary.latest_date ? daysBetween(summary.latest_date, today) : null;
  return {
    today,
    latestDate: summary.latest_date,
    daysOld,
    isStale: daysOld === null || daysOld > 2,
    observationCount: summary.observation_count,
  };
});

export interface PriceAlertRow {
  id: string;
  commodity_id: string;
  commodity_name: string;
  commodity_slug: string;
  category_slug: string;
  unit_symbol: string;
  market_id: string | null;
  market_name: string | null;
  region_name: string | null;
  condition_type: "above" | "below" | "change_pct";
  threshold_value: number;
  is_active: number;
  last_triggered_at: string | null;
  created_at: string;
  latest_price: number | null;
  latest_date: string | null;
}

export const getPriceAlerts = cache((userId: string): PriceAlertRow[] => {
  return all<PriceAlertRow>(
    `SELECT a.id, a.commodity_id, c.name AS commodity_name, c.slug AS commodity_slug,
            cat.slug AS category_slug, u.symbol AS unit_symbol,
            a.market_id, m.name AS market_name, r.name AS region_name,
            a.condition_type, a.threshold_value, a.is_active, a.last_triggered_at, a.created_at,
            (SELECT o.price FROM price_observations o
              WHERE o.commodity_id = a.commodity_id
                AND o.verification_status = 'verified'
                AND (a.market_id IS NULL OR o.market_id = a.market_id)
              ORDER BY o.observation_date DESC, o.collected_at DESC LIMIT 1) AS latest_price,
            (SELECT o.observation_date FROM price_observations o
              WHERE o.commodity_id = a.commodity_id
                AND o.verification_status = 'verified'
                AND (a.market_id IS NULL OR o.market_id = a.market_id)
              ORDER BY o.observation_date DESC, o.collected_at DESC LIMIT 1) AS latest_date
       FROM price_alerts a
       JOIN commodities c ON c.id = a.commodity_id
       JOIN commodity_categories cat ON cat.id = c.category_id
       JOIN units u ON u.id = c.default_unit_id
       LEFT JOIN markets m ON m.id = a.market_id
       LEFT JOIN regions r ON r.id = m.region_id
      WHERE a.user_id = ?
      ORDER BY a.created_at DESC`,
    userId,
  );
});

export const getUserSessions = cache((userId: string) => {
  return one<{ count: number; last_created_at: string | null }>(
    "SELECT COUNT(*) AS count, MAX(created_at) AS last_created_at FROM sessions WHERE user_id = ? AND expires_at > ?",
    userId,
    new Date().toISOString(),
  )!;
});

export interface ContributorStat {
  user_id: string;
  name: string;
  approved: number;
  rejected: number;
  pending: number;
  last_activity: string | null;
}

export const getContributorStats = cache((): ContributorStat[] => {
  return all<ContributorStat>(
    `SELECT u.id AS user_id, u.full_name AS name,
            SUM(CASE WHEN cs.status = 'approved' THEN 1 ELSE 0 END) AS approved,
            SUM(CASE WHEN cs.status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
            SUM(CASE WHEN cs.status IN ('pending','under_review','flagged') THEN 1 ELSE 0 END) AS pending,
            MAX(cs.created_at) AS last_activity
       FROM users u
       LEFT JOIN community_submissions cs ON cs.user_id = u.id
      GROUP BY u.id
      HAVING COUNT(cs.id) > 0
      ORDER BY approved DESC, last_activity DESC`,
  );
});

export const getUserContribution = cache((userId: string) => {
  return one<{ approved: number; rejected: number; pending: number; total: number }>(
    `SELECT SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
            SUM(CASE WHEN status IN ('pending','under_review','flagged') THEN 1 ELSE 0 END) AS pending,
            COUNT(*) AS total
       FROM community_submissions WHERE user_id = ?`,
    userId,
  )!;
});

export type ContributorTier = "baru" | "aktif" | "terverifikasi";

export function contributorTier(approved: number): ContributorTier {
  if (approved >= 10) return "terverifikasi";
  if (approved >= 3) return "aktif";
  return "baru";
}

/* ------------------------------------------------------------------ */
/* Developer API keys                                                  */
/* ------------------------------------------------------------------ */

export const getApiKeys = cache(() => {
  return all<{
    id: string;
    name: string;
    key_prefix: string;
    is_active: number;
    created_at: string;
    last_used_at: string | null;
  }>(
    "SELECT id, name, key_prefix, is_active, created_at, last_used_at FROM api_keys ORDER BY created_at DESC",
  );
});

export function getObservationsForExport(
  filters: { commoditySlug?: string; marketId?: string; from?: string; to?: string },
  limit = 5000,
): ObservationRow[] {
  const clauses: string[] = ["o.verification_status = 'verified'"];
  const params: SqlParam[] = [];
  if (filters.commoditySlug) {
    clauses.push("c.slug = ?");
    params.push(filters.commoditySlug);
  }
  if (filters.marketId) {
    clauses.push("o.market_id = ?");
    params.push(filters.marketId);
  }
  if (filters.from) {
    clauses.push("o.observation_date >= ?");
    params.push(filters.from);
  }
  if (filters.to) {
    clauses.push("o.observation_date <= ?");
    params.push(filters.to);
  }
  return all<ObservationRow>(
    `SELECT o.id, o.commodity_id, c.name AS commodity_name, c.slug AS commodity_slug,
            u.symbol AS unit_symbol, o.market_id, m.name AS market_name, r.name AS region_name,
            o.price, o.observation_date, o.collected_at, o.source_id, s.name AS source_name,
            s.source_type, o.verification_status, o.source_reference
       FROM price_observations o
       JOIN commodities c ON c.id = o.commodity_id
       JOIN units u ON u.id = o.unit_id
       JOIN markets m ON m.id = o.market_id
       JOIN regions r ON r.id = o.region_id
       JOIN data_sources s ON s.id = o.source_id
      WHERE ${clauses.join(" AND ")}
      ORDER BY o.observation_date DESC, o.commodity_id
      LIMIT ?`,
    ...params,
    limit,
  );
}
