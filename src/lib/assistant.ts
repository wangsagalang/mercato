import "server-only";
import {
  getAnomalies,
  getCommodities,
  getCommodityMarketLatest,
  getCommoditySeries,
  getCommodityStats,
  getCommoditySnapshots,
  getHighlights,
  getMarkets,
  getRegions,
} from "./queries";
import { getIntelligenceForCommodity } from "./analytics";
import { addDays, formatDate, formatIDR, formatPct, median, todayWIB } from "./format";
import type { Commodity, LatestPrice } from "./types";
import type { AssistantAnswer, AssistantFinding, AssistantSource, AssistantContext } from "./assistant-types";

export type { AssistantAnswer, AssistantFinding, AssistantSource };

const ALIASES: Record<string, string> = {
  beras: "beras-premium",
  "beras medium": "beras-medium",
  jagung: "jagung-pipil",
  cabai: "cabai-rawit-merah",
  cabe: "cabai-rawit-merah",
  rawit: "cabai-rawit-merah",
  keriting: "cabai-merah-keriting",
  "bawang merah": "bawang-merah",
  "bawang putih": "bawang-putih",
  bawang: "bawang-merah",
  tomat: "tomat-merah",
  kentang: "kentang",
  kubis: "kubis",
  kol: "kubis",
  wortel: "wortel",
  jeruk: "jeruk",
  pisang: "pisang",
  mangga: "mangga",
  apel: "apel",
  sapi: "daging-sapi",
  ayam: "daging-ayam",
  bandeng: "ikan-bandeng",
  tongkol: "ikan-tongkol",
  udang: "udang",
  telur: "telur-ayam",
  susu: "susu-uht",
  minyak: "minyak-goreng",
  gula: "gula-pasir",
  tepung: "tepung-terigu",
  garam: "garam",
  kopi: "kopi-robusta",
  kakao: "kakao",
  cokelat: "kakao",
};

function detectPeriod(text: string): { days: number; explicit: boolean } {
  const explicit = /(\d{1,2})\s*(hari|hr)\b/.exec(text);
  if (explicit) return { days: Math.min(365, Math.max(1, Number(explicit[1]))), explicit: true };
  const months = /(\d{1,2})\s*bulan/.exec(text);
  if (months) return { days: Math.min(365, Math.max(1, Number(months[1]) * 30)), explicit: true };
  if (/tahun/.test(text)) return { days: 365, explicit: true };
  if (/minggu/.test(text)) return { days: 7, explicit: true };
  if (/bulan/.test(text)) return { days: 30, explicit: true };
  return { days: 30, explicit: false };
}

function detectCommodity(question: string): { commodity: Commodity; ambiguous: boolean } | null {
  const text = question.toLowerCase();
  const commodities = getCommodities();
  const byName = [...commodities].sort((a, b) => b.name.length - a.name.length);
  for (const commodity of byName) {
    if (text.includes(commodity.name.toLowerCase())) return { commodity, ambiguous: false };
  }
  const aliases = Object.entries(ALIASES).sort((a, b) => b[0].length - a[0].length);
  for (const [alias, slug] of aliases) {
    if (text.includes(alias)) {
      const commodity = commodities.find((item) => item.slug === slug);
      if (commodity) return { commodity, ambiguous: ["cabai", "cabe", "bawang"].includes(alias) };
    }
  }
  return null;
}

function detectIntent(text: string):
  | "highest"
  | "lowest"
  | "compare"
  | "forecast"
  | "anomaly"
  | "trend"
  | "top"
  | "info"
  | "overview" {
  if (/prediksi|ramalan|estimasi|perkiraan|ke depan|forecast/.test(text)) return "forecast";
  if (/anomali|tidak biasa|tidak wajar|lonjakan/.test(text)) return "anomaly";
  if (/tertinggi|termahal|paling mahal|paling tinggi|terbesar/.test(text)) return "highest";
  if (/terendah|termurah|paling murah|paling rendah|terkecil/.test(text)) return "lowest";
  if (/banding|perbandingan|dibanding|antar wilayah|beberapa wilayah|vs\b/.test(text)) return "compare";
  if (/komoditas apa|apa yang naik|apa yang turun|kenaikan terbesar|penurunan terbesar/.test(text)) return "top";
  if (/tren|perkembangan|bergerak|histori|riwayat|naik|turun/.test(text)) return "trend";
  if (/apa itu|informasi|tentang|jelaskan/.test(text)) return "info";
  return "overview";
}

function marketSources(rows: LatestPrice[]): AssistantSource[] {
  const grouped = new Map<string, { dates: string[]; count: number }>();
  for (const row of rows) {
    const entry = grouped.get(row.source_name) ?? { dates: [], count: 0 };
    entry.dates.push(row.observation_date);
    entry.count += 1;
    grouped.set(row.source_name, entry);
  }
  return Array.from(grouped.entries())
    .map(([name, entry]) => {
      const dates = [...entry.dates].sort();
      return {
        name,
        date: dates[dates.length - 1],
        detail: `${entry.count} pasar${dates.length > 1 ? ` · ${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])}` : ""}`,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

const DEFAULT_LIMITATIONS = [
  "Versi ini menggunakan dataset contoh terstruktur, bukan kutipan harga resmi terkini.",
  "Harga adalah hasil observasi pasar, bukan harga transaksi individual atau harga eceran seragam.",
  "Pasar dengan tanggal observasi lama tidak diperlakukan sebagai harga hari ini.",
];

export function answerQuestion(question: string, context?: AssistantContext): AssistantAnswer {
  const trimmed = question.trim().slice(0, 400);
  const text = trimmed.toLowerCase();
  const detectedPeriod = detectPeriod(text);
  const periodDays = detectedPeriod.explicit ? detectedPeriod.days : context?.periodDays ?? 30;
  const intent = detectIntent(text);
  const matched = detectCommodity(text);
  const contextualCommodity =
    !matched && context?.commoditySlug
      ? getCommodities().find((item) => item.slug === context.commoditySlug)
      : undefined;
  const effectiveMatch = matched ?? (contextualCommodity ? { commodity: contextualCommodity, ambiguous: false } : null);
  const continued = !matched && Boolean(contextualCommodity);
  const generatedAt = new Date().toISOString();
  const today = todayWIB();

  if (!effectiveMatch) {
    if (intent === "top" || /harga|pasar|komoditas/.test(text)) {
      const highlights = getHighlights();
      const down = /turun|penurunan/.test(text);
      const items = down ? highlights.losers : highlights.gainers;
      const analysis: string[] = [];
      for (const item of items) {
        analysis.push(
          `${item.name}: rata-rata ${formatIDR(item.latest_avg)} per ${item.unit_symbol}, perubahan ${formatPct(item.change_pct)} dibanding tujuh hari sebelumnya (${item.market_count} pasar).`,
        );
      }
      const sources = items
        .map((item) => item.source_names)
        .join(", ")
        .split(", ")
        .filter(Boolean);
      const latestDates = items
        .map((item) => item.last_observed_at?.slice(0, 10))
        .filter((date): date is string => Boolean(date))
        .sort();

      return {
        question: trimmed,
        intent: down ? "top_losers" : "top_gainers",
        answerable: true,
        summary: down
          ? `Komoditas dengan penurunan tujuh hari terbesar adalah ${items[0]?.name ?? "—"} (${formatPct(items[0]?.change_pct)}).`
          : `Komoditas dengan kenaikan tujuh hari terbesar adalah ${items[0]?.name ?? "—"} (${formatPct(items[0]?.change_pct)}).`,
        analysis,
        findings: items.map((item) => ({
          label: item.name,
          value: `${formatIDR(item.latest_avg)} (${formatPct(item.change_pct, 1)})`,
        })),
        limitations: [
          ...DEFAULT_LIMITATIONS,
          "Peringkat dihitung dari rata-rata harga pasar, bukan dari seluruh baris observasi.",
        ],
        sources: sources.length
          ? [
              {
                name: Array.from(new Set(sources)).join(" · "),
                date: latestDates[latestDates.length - 1] ?? today,
                detail: "Observasi terbaru pada pasar yang membentuk rata-rata",
              },
            ]
          : [],
        periodDays: 7,
        generatedAt,
      };
    }

    return {
      question: trimmed,
      intent: "help",
      answerable: false,
      summary:
        "Saya belum menemukan komoditas yang Anda maksud. Sebutkan nama komoditas dengan lebih spesifik agar saya bisa mengambil data yang tepat.",
      analysis: [
        "Contoh pertanyaan yang dapat saya jawab: “Pasar mana yang harga cabai rawit tertinggi?”, “Bagaimana tren beras premium 30 hari terakhir?”, atau “Bandingkan harga telur ayam di Jakarta dan Surabaya.”",
        `Komoditas yang tersedia antara lain: ${getCommodities()
          .slice(0, 8)
          .map((item) => item.name)
          .join(", ")}, dan lainnya di halaman Eksplorasi Harga.`,
      ],
      findings: [],
      limitations: DEFAULT_LIMITATIONS,
      sources: [],
      periodDays,
      generatedAt,
    };
  }

  const { commodity, ambiguous } = effectiveMatch;
  const ambiguityNote = ambiguous
    ? `Pertanyaan Anda menyebut nama umum; saya menggunakan ${commodity.name} sebagai komoditas yang paling relevan. Sebutkan nama lengkap untuk komoditas lain.`
    : null;
  const continuationNote = continued
    ? `Melanjutkan konteks percakapan sebelumnya untuk ${commodity.name}.`
    : null;

  const allMarkets = getCommodityMarketLatest(commodity.id);
  const regions = getRegions();
  const marketsList = getMarkets();
  const explicitRegion = regions.find((region) => text.includes(region.name.toLowerCase()));
  const explicitMarket = marketsList
    .filter((market) => text.includes(market.name.toLowerCase()))
    .sort((a, b) => b.name.length - a.name.length)[0];
  const contextualMarket =
    !explicitMarket && !explicitRegion && context?.marketId
      ? marketsList.find((market) => market.id === context.marketId)
      : undefined;
  const contextualRegion =
    !explicitMarket && !explicitRegion && !contextualMarket && context?.regionId
      ? regions.find((region) => region.id === context.regionId)
      : undefined;
  const marketMatch = explicitMarket ?? contextualMarket;
  const regionMatch = explicitRegion ?? contextualRegion;
  let filtered = allMarkets;
  if (marketMatch) filtered = allMarkets.filter((market) => market.market_id === marketMatch.id);
  else if (regionMatch) filtered = allMarkets.filter((market) => market.region_id === regionMatch.id);

  const filterNote = `${continued ? `Melanjutkan konteks ${commodity.name}. ` : ""}${
    marketMatch
      ? `Difilter ke ${marketMatch.name}.`
      : regionMatch
        ? `Difilter ke wilayah ${regionMatch.name}.`
        : "Mencakup seluruh pasar yang memiliki observasi terverifikasi."
  }`;

  const baseAnswer = {
    question: trimmed,
    commodity: { name: commodity.name, slug: commodity.slug },
    periodDays,
    context: {
      commoditySlug: commodity.slug,
      marketId: marketMatch?.id,
      regionId: marketMatch ? marketMatch.region_id : regionMatch?.id,
      periodDays,
    },
    generatedAt,
  };

  if (!allMarkets.length) {
    return {
      ...baseAnswer,
      intent,
      answerable: false,
      summary: `Belum ada observasi terverifikasi untuk ${commodity.name}.`,
      analysis: ["Data akan tersedia setelah sumber resmi atau laporan komunitas melewati validasi dan moderasi."],
      findings: [],
      limitations: DEFAULT_LIMITATIONS,
      sources: [],
    };
  }

  if (filtered.length === 0) {
    return {
      ...baseAnswer,
      intent,
      answerable: false,
      summary: `Tidak ada observasi ${commodity.name} pada lokasi yang Anda sebutkan.`,
      analysis: [
        `Pasar yang memiliki data untuk ${commodity.name}: ${allMarkets
          .slice(0, 6)
          .map((market) => `${market.market_name} (${market.region_name})`)
          .join(", ")}.`,
        filterNote,
      ],
      findings: [],
      limitations: DEFAULT_LIMITATIONS,
      sources: marketSources(allMarkets.slice(0, 6)),
    };
  }

  const prices = filtered.map((market) => market.price);
  const lowest = filtered[filtered.length - 1];
  const highest = filtered[0];
  const medianPrice = median(prices);
  const stats = getCommodityStats(
    commodity.id,
    periodDays,
    marketMatch?.id,
  );
  const series = getCommoditySeries(commodity.id, periodDays, marketMatch?.id);
  const firstPoint = series[0];
  const lastPoint = series[series.length - 1];
  const trendChange =
    firstPoint && lastPoint && firstPoint.price > 0
      ? ((lastPoint.price - firstPoint.price) / firstPoint.price) * 100
      : null;
  const direction = trendChange === null ? "belum dapat ditentukan" : trendChange > 1 ? "naik" : trendChange < -1 ? "turun" : "relatif stabil";
  const sources = marketSources(filtered);
  const latestDate = filtered.reduce((latest, market) => (market.observation_date > latest ? market.observation_date : latest), filtered[0].observation_date);
  const ambiguityLimitations = ambiguityNote ? [ambiguityNote] : [];

  if (intent === "highest" || intent === "lowest") {
    const ordered = intent === "highest" ? filtered.slice(0, 5) : [...filtered].reverse().slice(0, 5);
    const top = ordered[0];
    return {
      ...baseAnswer,
      intent: `price_${intent}`,
      answerable: true,
      summary:
        intent === "highest"
          ? `${top.market_name} mencatat harga ${commodity.name} tertinggi: ${formatIDR(top.price)} per ${commodity.unit_symbol}.`
          : `${top.market_name} mencatat harga ${commodity.name} terendah: ${formatIDR(top.price)} per ${commodity.unit_symbol}.`,
      analysis: [
        filterNote,
        `Dari ${filtered.length} pasar, harga bergerak antara ${formatIDR(lowest.price)} dan ${formatIDR(highest.price)} per ${commodity.unit_symbol}. Median ${formatIDR(medianPrice)}.`,
        ...ordered.map(
          (market, index) =>
            `${index + 1}. ${market.market_name} (${market.region_name}): ${formatIDR(market.price)} — observasi ${formatDate(market.observation_date)}, sumber ${market.source_name}.`,
        ),
      ],
      findings: [
        { label: "Harga tertinggi", value: `${formatIDR(highest.price)} · ${highest.market_name}` },
        { label: "Harga terendah", value: `${formatIDR(lowest.price)} · ${lowest.market_name}` },
        { label: "Median", value: formatIDR(medianPrice) },
        { label: "Pasar dibandingkan", value: `${filtered.length}` },
      ],
      limitations: [
        ...DEFAULT_LIMITATIONS,
        ...ambiguityLimitations,
        "Harga terendah belum tentu pilihan terbaik; kualitas, jarak, dan biaya distribusi tidak dihitung.",
        ...(filtered.some((market) => market.observation_date !== latestDate)
          ? [`Sebagian pasar memiliki tanggal observasi lebih lama dari ${formatDate(latestDate)}.`]
          : []),
      ],
      sources,
    };
  }

  if (intent === "compare") {
    const byRegion = new Map<string, number[]>();
    for (const market of filtered) {
      const list = byRegion.get(market.region_name) ?? [];
      list.push(market.price);
      byRegion.set(market.region_name, list);
    }
    const regionLines = Array.from(byRegion.entries()).map(([region, values]) => ({
      region,
      average: values.reduce((a, b) => a + b, 0) / values.length,
      count: values.length,
    }));
    regionLines.sort((a, b) => b.average - a.average);
    const spreadPct = lowest.price > 0 ? ((highest.price - lowest.price) / lowest.price) * 100 : 0;
    return {
      ...baseAnswer,
      intent: "comparison",
      answerable: true,
      summary: `Harga ${commodity.name} berbeda ${formatPct(spreadPct)} antara ${highest.market_name} (${formatIDR(highest.price)}) dan ${lowest.market_name} (${formatIDR(lowest.price)}).`,
      analysis: [
        filterNote,
        `Selisih nominal ${formatIDR(highest.price - lowest.price)} per ${commodity.unit_symbol}. Median pasar ${formatIDR(medianPrice)}.`,
        ...regionLines
          .slice(0, 6)
          .map((line) => `${line.region}: rata-rata ${formatIDR(line.average)} dari ${line.count} pasar.`),
        "Perbedaan dapat berasal dari kualitas komoditas, biaya distribusi, dan waktu pengamatan yang tidak seragam.",
      ],
      findings: [
        { label: "Selisih tertinggi–terendah", value: formatIDR(highest.price - lowest.price) },
        { label: "Selisih persentase", value: formatPct(spreadPct) },
        { label: "Median pasar", value: formatIDR(medianPrice) },
        { label: "Pasar dibandingkan", value: `${filtered.length}` },
      ],
      limitations: [...DEFAULT_LIMITATIONS, ...ambiguityLimitations],
      sources,
    };
  }

  if (intent === "forecast") {
    const intelligence = getIntelligenceForCommodity(commodity);
    if (!intelligence?.forecast) {
      return {
        ...baseAnswer,
        intent: "forecast",
        answerable: false,
        summary: `Data historis ${commodity.name} belum mencukupi untuk membuat estimasi.`,
        analysis: [
          "Estimasi hanya dibuat jika tersedia minimal 21 observasi harian. Sistem memilih tidak menampilkan prediksi daripada memberikan angka tanpa dasar.",
          `Saat ini tersedia ${series.length} titik observasi pada periode ${periodDays} hari.`,
        ],
        findings: [],
        limitations: [...DEFAULT_LIMITATIONS, ...ambiguityLimitations],
        sources,
      };
    }
    const forecast = intelligence.forecast;
    const last = forecast.points[forecast.points.length - 1];
    const basis = intelligence.snapshot.latest_avg;
    const delta = basis ? ((last.estimate - basis) / basis) * 100 : null;
    return {
      ...baseAnswer,
      intent: "forecast",
      answerable: true,
      summary: `Estimasi baseline tujuh hari ke depan untuk ${commodity.name} adalah ${formatIDR(last.estimate)} per ${commodity.unit_symbol} (${formatPct(delta)} dari rata-rata terakhir).`,
      analysis: [
        `Rentang ketidakpastian 95%: ${formatIDR(last.lower)} — ${formatIDR(last.upper)}.`,
        `Model dilatih pada ${forecast.sampleDays} observasi harian terakhir. Tingkat keyakinan: ${forecast.confidence}.`,
        forecast.backtestMape !== null
          ? `Backtest out-of-sample 7 hari menghasilkan MAPE ${forecast.backtestMape.toFixed(1).replace(".", ",")}% pada dataset contoh.`
          : "Backtest belum dapat dihitung karena data historis terbatas.",
        `Arah tren 30 hari: ${intelligence.trend30?.direction ?? "—"} (${formatPct(intelligence.trend30?.changePct)}).`,
        "Angka ini adalah ekstrapolasi statistik, bukan prediksi pasti. Faktor cuaca, kebijakan, dan gangguan pasokan tidak dimasukkan.",
      ],
      findings: [
        { label: "Estimasi hari ke-7", value: formatIDR(last.estimate) },
        { label: "Batas bawah", value: formatIDR(last.lower) },
        { label: "Batas atas", value: formatIDR(last.upper) },
        { label: "Keyakinan model", value: forecast.confidence },
        {
          label: "Backtest MAPE",
          value: forecast.backtestMape !== null ? `${forecast.backtestMape.toFixed(1).replace(".", ",")}%` : "—",
        },
      ],
      limitations: [
        ...DEFAULT_LIMITATIONS,
        "Estimasi tidak boleh dianggap sebagai harga yang akan terjadi atau rekomendasi transaksi.",
        ...ambiguityLimitations,
      ],
      sources,
    };
  }

  if (intent === "anomaly") {
    const anomalies = getAnomalies(20).filter((item) => item.commodity_id === commodity.id);
    return {
      ...baseAnswer,
      intent: "anomaly",
      answerable: true,
      summary: anomalies.length
        ? `Terdapat ${anomalies.length} perubahan harian ${commodity.name} yang berada di luar pola normal dua standar deviasi.`
        : `Tidak ada anomali statistik ${commodity.name} pada periode analisis 60 hari terakhir.`,
      analysis: anomalies.length
        ? anomalies.map(
            (item) =>
              `${formatDate(item.date)}: perubahan ${formatPct(item.change_pct)} (z-score ${item.z_score.toFixed(2)}), harga ${formatIDR(item.price)} per ${item.unit}.`,
          )
        : [
            "Ambang anomali adalah |z-score| ≥ 2 terhadap distribusi perubahan harian 60 hari.",
            "Tidak adanya anomali bukan berarti harga stabil secara fundamental — hanya tidak ada lonjakan statistik.",
          ],
      findings: anomalies.map((item) => ({
        label: formatDate(item.date),
        value: `${formatPct(item.change_pct)} · z ${item.z_score.toFixed(2)}`,
      })),
      limitations: [
        ...DEFAULT_LIMITATIONS,
        "Anomali statistik tidak otomatis berarti data salah; moderator tetap memeriksa sumber bila diperlukan.",
      ],
      sources,
    };
  }

  if (intent === "info") {
    return {
      ...baseAnswer,
      intent: "info",
      answerable: true,
      summary: `${commodity.name} adalah komoditas kategori ${commodity.category_name} dengan satuan acuan ${commodity.unit_symbol}.`,
      analysis: [
        commodity.description ?? `Komoditas ${commodity.name} dipantau di ${filtered.length} pasar.`,
        `Harga rata-rata terbaru ${formatIDR(medianPrice)} per ${commodity.unit_symbol}, dengan rentang ${formatIDR(lowest.price)} — ${formatIDR(highest.price)}.`,
        `Data berasal dari ${sources.length} sumber; observasi terbaru ${formatDate(latestDate)}.`,
      ],
      findings: [
        { label: "Kategori", value: commodity.category_name },
        { label: "Satuan", value: commodity.unit_symbol },
        { label: "Harga rata-rata", value: formatIDR(stats?.latest) },
        { label: "Pasar", value: `${filtered.length}` },
      ],
      limitations: [...DEFAULT_LIMITATIONS, ...ambiguityLimitations],
      sources,
    };
  }

  // Trend / overview
  return {
    ...baseAnswer,
    intent: "trend",
    answerable: true,
    summary:
      trendChange === null
        ? `Belum cukup data untuk menyimpulkan arah harga ${commodity.name} pada ${periodDays} hari terakhir.`
        : `Harga ${commodity.name} ${direction} ${Math.abs(trendChange).toFixed(1).replace(".", ",")}% dalam ${periodDays} hari terakhir.`,
    analysis: [
      filterNote,
      `Rata-rata ${periodDays} hari: ${formatIDR(stats?.average)} per ${commodity.unit_symbol}; tertinggi ${formatIDR(stats?.max)}, terendah ${formatIDR(stats?.min)}.`,
      `Harga pasar terbaru bergerak antara ${formatIDR(lowest.price)} (${lowest.market_name}) dan ${formatIDR(highest.price)} (${highest.market_name}); median ${formatIDR(medianPrice)}.`,
      `Volatilitas perubahan harian ${stats ? stats.volatility.toFixed(2).replace(".", ",") : "—"}%. Observasi terbaru ${formatDate(latestDate)}.`,
    ],
    findings: [
      { label: "Arah tren", value: direction },
      { label: "Perubahan periode", value: formatPct(trendChange) },
      { label: "Rata-rata", value: formatIDR(stats?.average) },
      { label: "Volatilitas harian", value: stats ? `${stats.volatility.toFixed(2).replace(".", ",")}%` : "—" },
    ],
    limitations: [
      ...DEFAULT_LIMITATIONS,
      ...ambiguityLimitations,
      "Arah historis tidak menjamin arah harga ke depan.",
      ...(series.length < periodDays ? [`Data aktual mencakup ${series.length} dari ${periodDays} hari yang diminta.`] : []),
    ],
    sources,
  };
}
