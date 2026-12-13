import "server-only";
import { addDays, stdDev, todayWIB } from "./format";
import {
  getAllDailySeries,
  getAllMarketLatest,
  getAnomalies,
  getCommodities,
  getCommodityMarketLatest,
  getCommoditySnapshots,
} from "./queries";
import type { SeriesPoint } from "./queries";
import type { Commodity, CommoditySnapshot, LatestPrice } from "./types";

export interface TrendResult {
  direction: "naik" | "turun" | "stabil";
  changePct: number;
  slopePctPerDay: number;
  upDayShare: number;
  momentum7d: number;
  periodDays: number;
}

export function detectTrend(series: SeriesPoint[]): TrendResult | null {
  if (series.length < 5) return null;
  const prices = series.map((p) => p.price);
  const first = prices[0];
  const last = prices[prices.length - 1];
  const changePct = first ? ((last - first) / first) * 100 : 0;

  // Ordinary least squares on price levels, normalized to % per day
  const n = prices.length;
  const meanX = (n - 1) / 2;
  const meanY = prices.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - meanX) * (prices[i] - meanY);
    den += (i - meanX) ** 2;
  }
  const slope = den ? num / den : 0;
  const slopePctPerDay = meanY ? (slope / meanY) * 100 : 0;

  let upDays = 0;
  for (let i = 1; i < n; i++) if (prices[i] >= prices[i - 1]) upDays++;
  const upDayShare = n > 1 ? upDays / (n - 1) : 0;

  const lastIndex = n - 1;
  const weekAgoIndex = Math.max(0, lastIndex - 7);
  const prevWeekIndex = Math.max(0, lastIndex - 14);
  const momentum7d = prices[weekAgoIndex]
    ? ((prices[lastIndex] - prices[weekAgoIndex]) / prices[weekAgoIndex]) * 100
    : 0;
  const prevMomentum = prices[prevWeekIndex]
    ? ((prices[weekAgoIndex] - prices[prevWeekIndex]) / prices[prevWeekIndex]) * 100
    : 0;

  const direction = changePct > 1.5 ? "naik" : changePct < -1.5 ? "turun" : "stabil";

  return {
    direction,
    changePct,
    slopePctPerDay,
    upDayShare,
    momentum7d: momentum7d - prevMomentum,
    periodDays: 30,
  };
}

export interface ForecastPoint {
  date: string;
  estimate: number;
  lower: number;
  upper: number;
}

export interface ForecastResult {
  points: ForecastPoint[];
  method: string;
  confidence: "rendah" | "sedang" | "tinggi";
  residualPct: number;
  sampleDays: number;
  horizonDays: number;
  backtestMape: number | null;
  backtestSamples: number;
}

/**
 * Baseline log-linear trend with an uncertainty band.
 * Deliberately simple and fully explainable. Not a production model.
 */
export function forecastSeries(
  series: SeriesPoint[],
  horizon = 7,
  minPoints = 21,
): ForecastResult | null {
  if (series.length < minPoints) return null;
  const slice = series.slice(-45);
  const ys = slice.map((p) => Math.log(Math.max(1, p.price)));
  const n = ys.length;
  const meanX = (n - 1) / 2;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - meanX) * (ys[i] - meanY);
    den += (i - meanX) ** 2;
  }
  const slope = den ? num / den : 0;
  const intercept = meanY - slope * meanX;

  const residuals = ys.map((y, i) => y - (intercept + slope * i));
  const residualSd = stdDev(residuals);
  const residualPct = (Math.exp(residualSd) - 1) * 100;
  const band = 1.96 * residualSd;

  const lastDate = slice[slice.length - 1].date;
  const points: ForecastPoint[] = [];
  for (let step = 1; step <= horizon; step++) {
    const projected = intercept + slope * (n - 1 + step);
    const estimate = Math.exp(projected);
    points.push({
      date: addDays(lastDate, step),
      estimate: Math.round(estimate),
      lower: Math.round(Math.exp(projected - band)),
      upper: Math.round(Math.exp(projected + band)),
    });
  }

  const confidenceBase =
    n >= 55 && residualPct < 2.5 ? "tinggi" : n >= 25 && residualPct < 5 ? "sedang" : "rendah";

  // Simple out-of-sample backtest: fit on the first n-7 points, predict the
  // final 7, then compare with actuals. Reported as MAPE.
  let backtestMape: number | null = null;
  const backtestSamples = 7;
  if (series.length >= backtestSamples + 21) {
    const train = series.slice(0, -backtestSamples).slice(-45);
    const test = series.slice(-backtestSamples);
    const trainYs = train.map((point) => Math.log(Math.max(1, point.price)));
    const trainMeanX = (train.length - 1) / 2;
    const trainMeanY = trainYs.reduce((a, b) => a + b, 0) / train.length;
    let trainNum = 0;
    let trainDen = 0;
    for (let i = 0; i < train.length; i++) {
      trainNum += (i - trainMeanX) * (trainYs[i] - trainMeanY);
      trainDen += (i - trainMeanX) ** 2;
    }
    const trainSlope = trainDen ? trainNum / trainDen : 0;
    const trainIntercept = trainMeanY - trainSlope * trainMeanX;
    const errors = test.map((actual, index) => {
      const projected = Math.exp(trainIntercept + trainSlope * (train.length - 1 + index + 1));
      return Math.abs((actual.price - projected) / actual.price) * 100;
    });
    backtestMape = errors.reduce((a, b) => a + b, 0) / errors.length;
  }

  const confidence =
    backtestMape !== null && backtestMape > 6
      ? "rendah"
      : confidenceBase;

  return {
    points,
    method: "Regresi log-linier 45 observasi terakhir dengan pita 95%",
    confidence,
    residualPct,
    sampleDays: n,
    horizonDays: horizon,
    backtestMape,
    backtestSamples,
  };
}

export interface CommodityIntelligence {
  snapshot: CommoditySnapshot;
  trend30: TrendResult | null;
  trend90: TrendResult | null;
  forecast: ForecastResult | null;
  lastDate: string | null;
  volatility30: number;
  regionalSpreadPct: number;
  lowestMarket: { name: string; price: number } | null;
  highestMarket: { name: string; price: number } | null;
}

export function buildCommodityIntelligence(
  commodity: Commodity,
  snapshot: CommoditySnapshot,
  series90: SeriesPoint[],
  markets: LatestPrice[],
): CommodityIntelligence | null {
  const series30 = series90.slice(-30);
  if (!series30.length) return null;

  const trend30 = detectTrend(series30);
  const trend90 = detectTrend(series90);
  const forecast = forecastSeries(series30, 7, 21);

  const returns: number[] = [];
  for (let i = 1; i < series30.length; i++) {
    const prev = series30[i - 1].price;
    if (prev > 0) returns.push(((series30[i].price - prev) / prev) * 100);
  }

  const lowest = markets.length ? markets[markets.length - 1] : null;
  const highest = markets.length ? markets[0] : null;

  return {
    snapshot,
    trend30,
    trend90,
    forecast,
    lastDate: series30[series30.length - 1]?.date ?? null,
    volatility30: stdDev(returns),
    regionalSpreadPct:
      lowest && highest && lowest.price > 0
        ? ((highest.price - lowest.price) / lowest.price) * 100
        : 0,
    lowestMarket: lowest ? { name: lowest.market_name, price: lowest.price } : null,
    highestMarket: highest ? { name: highest.market_name, price: highest.price } : null,
  };
}

export function getIntelligenceForCommodity(commodity: Commodity): CommodityIntelligence | null {
  const snapshot = getCommoditySnapshots().find((item) => item.id === commodity.id);
  if (!snapshot) return null;
  const series90 = getAllDailySeries(90)
    .filter((row) => row.commodity_id === commodity.id)
    .map((row) => ({ date: row.date, price: row.price, markets: row.markets }));
  const markets = getAllMarketLatest()
    .filter((row) => row.commodity_id === commodity.id)
    .map((row) => ({
      market_id: row.market_id,
      market_name: row.market_name,
      region_id: row.region_id,
      region_name: row.region_name,
      price: row.price,
      observation_date: row.observation_date,
      collected_at: row.collected_at,
      source_name: row.source_name,
      source_type: row.source_type,
      verification_status: row.verification_status,
    }));
  return buildCommodityIntelligence(commodity, snapshot, series90, markets);
}

export function getMarketIntelligence(commodityId: string) {
  const markets = getCommodityMarketLatest(commodityId);
  const median =
    markets.length === 0
      ? 0
      : (() => {
          const sorted = markets.map((m) => m.price).sort((a, b) => a - b);
          const mid = Math.floor(sorted.length / 2);
          return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        })();

  return markets.map((m) => ({
    ...m,
    deviationPct: median ? ((m.price - median) / median) * 100 : 0,
  }));
}

let intelligenceCache: { at: number; value: ReturnType<typeof computeIntelligenceOverview> } | null = null;

export function getIntelligenceOverview() {
  const now = Date.now();
  if (intelligenceCache && now - intelligenceCache.at < 60_000) return intelligenceCache.value;
  const value = computeIntelligenceOverview();
  intelligenceCache = { at: now, value };
  return value;
}

function computeIntelligenceOverview() {
  const commodities = getCommodities();
  const snapshots = getCommoditySnapshots();
  const snapshotMap = new Map(snapshots.map((snapshot) => [snapshot.id, snapshot]));

  const seriesMap = new Map<string, SeriesPoint[]>();
  for (const row of getAllDailySeries(90)) {
    const list = seriesMap.get(row.commodity_id) ?? [];
    list.push({ date: row.date, price: row.price, markets: row.markets });
    seriesMap.set(row.commodity_id, list);
  }

  const marketsMap = new Map<string, LatestPrice[]>();
  for (const row of getAllMarketLatest()) {
    const list = marketsMap.get(row.commodity_id) ?? [];
    list.push(row);
    marketsMap.set(row.commodity_id, list);
  }

  const list = commodities
    .map((commodity) => {
      const snapshot = snapshotMap.get(commodity.id);
      if (!snapshot) return null;
      return buildCommodityIntelligence(
        commodity,
        snapshot,
        seriesMap.get(commodity.id) ?? [],
        marketsMap.get(commodity.id) ?? [],
      );
    })
    .filter((item): item is CommodityIntelligence => Boolean(item));

  const anomalies = getAnomalies(8);
  const rising = list
    .filter((x) => x.trend30?.direction === "naik")
    .sort((a, b) => (b.trend30?.changePct ?? 0) - (a.trend30?.changePct ?? 0));
  const falling = list
    .filter((x) => x.trend30?.direction === "turun")
    .sort((a, b) => (a.trend30?.changePct ?? 0) - (b.trend30?.changePct ?? 0));
  const volatile = [...list].sort((a, b) => b.volatility30 - a.volatility30).slice(0, 5);
  const divergent = [...list].sort((a, b) => b.regionalSpreadPct - a.regionalSpreadPct).slice(0, 5);

  return {
    list,
    rising,
    falling,
    volatile,
    divergent,
    anomalies,
    generatedAt: new Date().toISOString(),
    today: todayWIB(),
  };
}
