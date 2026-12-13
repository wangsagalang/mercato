import Link from "next/link";
import { ArrowUpRight, Info } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Change } from "@/components/ui/change";
import { Freshness } from "@/components/ui/freshness";
import { SectionHeader, TextLink } from "@/components/ui/section";
import { CommodityMark } from "@/components/commodity-mark";
import { ComparisonBarChart } from "@/components/charts/comparison-chart";
import { MarketLineChart } from "@/components/charts/multiline-chart";
import { FilterSelect } from "@/components/ui/filter-select";
import { DemoNotice } from "@/components/demo-notice";
import {
  getCommodities,
  getCommodityBySlug,
  getCommoditySeriesByMarket,
  getComparison,
} from "@/lib/queries";
import { formatDate, formatIDR, formatNumber, formatPct, median } from "@/lib/format";
import { buildQuery, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Perbandingan Pasar",
  description: "Bandingkan harga satu komoditas di banyak pasar dan wilayah.",
};

const ranges = [
  { days: 7, label: "7H" },
  { days: 30, label: "30H" },
  { days: 90, label: "90H" },
  { days: 180, label: "6B" },
];

const palette = ["var(--color-accent)", "var(--color-primary)", "#e2793c", "var(--color-danger)", "#f0a768", "#8a5a1c"];

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const slug = typeof params.commodity === "string" ? params.commodity : "cabai-rawit-merah";
  const daysParam = typeof params.days === "string" ? Number(params.days) : 30;
  const days = ranges.some((range) => range.days === daysParam) ? daysParam : 30;

  const commodities = getCommodities();
  const commodity = getCommodityBySlug(slug) ?? commodities[0];
  const comparison = commodity ? getComparison(commodity.id) : null;
  const markets = comparison?.markets ?? [];
  const latestDate = markets.reduce<string | null>(
    (latest, market) => (!latest || market.observation_date > latest ? market.observation_date : latest),
    null,
  );
  const outdated = latestDate
    ? markets.filter((market) => market.observation_date < latestDate)
    : [];

  const prices = markets.map((market) => market.price);
  const medianPrice = prices.length ? median(prices) : 0;
  const chartData = [...markets]
    .sort((a, b) => b.price - a.price)
    .map((market) => ({
      name: market.market_name,
      region: market.region_name,
      price: market.price,
    }));
  const extremes = markets.length > 6 ? [...markets.slice(0, 3), ...markets.slice(-3)] : markets;
  const series = commodity ? getCommoditySeriesByMarket(commodity.id, days) : [];
  const rowMap = new Map<string, Record<string, string | number>>();
  for (const point of series) {
    if (!extremes.some((market) => market.market_id === point.market_id)) continue;
    const row = rowMap.get(point.date) ?? { date: point.date };
    row[point.market_name] = point.price;
    rowMap.set(point.date, row);
  }
  const lineData = Array.from(rowMap.values()).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const lineSeries = extremes.map((market, index) => ({
    key: market.market_name,
    name: market.market_name,
    color: palette[index % palette.length],
  }));

  return (
    <>
      <PageHeader
        eyebrow="Perbandingan pasar"
        title="Satu komoditas. Banyak pasar."
        description="Bandingkan harga pada satuan yang sama, lihat selisih nominal dan persentase, serta periksa tanggal observasi sebelum menarik kesimpulan."
        meta={
          <>
            <span>{formatNumber(markets.length)} pasar dibandingkan</span>
            <span className="text-line-strong">·</span>
            <span>{commodity?.unit_symbol}</span>
            <span className="text-line-strong">·</span>
            <span>Median {formatIDR(medianPrice)}</span>
          </>
        }
        aside={<DemoNotice compact className="max-w-sm" />}
      />

      <div className="container-page">
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center gap-3">
            {commodity && <CommodityMark category={commodity.category_slug} size="md" />}
            <FilterSelect
              name="commodity"
              value={commodity?.slug ?? ""}
              options={commodities.map((item) => ({ value: item.slug, label: item.name }))}
              ariaLabel="Pilih komoditas"
              className="field h-11 w-[220px] py-0 text-[13px]"
            />
            <div className="flex items-center gap-0.5 rounded-full bg-fg/[0.06] p-1">
              {ranges.map((range) => (
                <Link
                  key={range.days}
                  href={`/compare${buildQuery({}, { commodity: commodity?.slug, days: range.days })}`}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors",
                    range.days === days ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
                  )}
                >
                  {range.label}
                </Link>
              ))}
            </div>
          </div>
          <p className="max-w-sm text-[12px] leading-relaxed text-muted">
            Perbandingan hanya dilakukan pada komoditas dan satuan yang sama. Tanggal observasi
            ditampilkan pada setiap baris.
          </p>
        </div>

        {markets.length === 0 ? (
          <div className="mt-10 border border-line bg-surface p-12 text-center">
            <p className="text-[14px] font-semibold">Belum ada data perbandingan</p>
            <p className="mx-auto mt-2 max-w-md text-[12px] leading-relaxed text-muted">
              Komoditas ini belum memiliki observasi terverifikasi di lebih dari satu pasar.
            </p>
            <Link href="/prices" className="mt-5 inline-flex h-11 items-center rounded-full bg-primary px-5 text-[13px] font-semibold text-ivory">
              Kembali ke katalog
            </Link>
          </div>
        ) : (
          <>
            {/* Summary */}
            <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
              {[
                { label: "Terendah", value: formatIDR(comparison?.lowest?.price), sub: comparison?.lowest?.market_name, tone: "lime" },
                { label: "Tertinggi", value: formatIDR(comparison?.highest?.price), sub: comparison?.highest?.market_name, tone: "forest" },
                { label: "Median pasar", value: formatIDR(medianPrice), sub: `${markets.length} pasar`, tone: "neutral" },
                {
                  label: "Selisih tertinggi",
                  value: formatIDR(comparison?.spread),
                  sub: `${formatPct(comparison?.spreadPct)} dari harga terendah`,
                  tone: "neutral",
                },
              ].map((item) => (
                <div key={item.label} className="bg-surface px-5 py-4">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{item.label}</p>
                  <p className="tnum mt-2 text-[19px] font-semibold tracking-tight">{item.value}</p>
                  <p className="mt-1 truncate text-[11px] text-muted">{item.sub}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-12">
              <section className="lg:col-span-7">
                <SectionHeader
                  index="01"
                  eyebrow="Sebaran harga"
                  title="Harga terbaru per pasar"
                  description={`Diurutkan dari harga tertinggi. Median ditandai garis putus-putus.`}
                />
                <div className="mt-4 border border-line bg-surface px-4 pt-4">
                  <ComparisonBarChart data={chartData} median={medianPrice} unit={commodity?.unit_symbol ?? "kg"} />
                </div>
              </section>

              <aside className="lg:col-span-5">
                <SectionHeader
                  index="02"
                  eyebrow="Cara membaca"
                  title="Selisih, bukan kesimpulan."
                />
                <div className="mt-4 border border-line bg-surface">
                  <div className="space-y-4 p-5">
                    <p className="text-[12px] leading-relaxed text-muted">
                      Selisih harga antarpasar dapat dipengaruhi kualitas komoditas, biaya
                      distribusi, volume pasokan, dan waktu pengamatan. Harga terendah belum tentu
                      merupakan pilihan terbaik.
                    </p>
                    <div className="flex items-start gap-2.5 rounded-xl border border-line bg-canvas/60 p-3">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                      <p className="text-[11.5px] leading-relaxed text-muted">
                        {outdated.length > 0
                          ? `${outdated.length} pasar memiliki tanggal observasi lebih lama dari ${formatDate(latestDate)}. Harga tersebut tidak boleh diperlakukan sebagai harga hari ini.`
                          : "Semua pasar memiliki tanggal observasi terbaru yang sama."}
                      </p>
                    </div>
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                        Sebaran pasar
                      </p>
                      <div className="flex items-end gap-1">
                        {chartData.slice(0, 14).map((market) => (
                          <div
                            key={market.name}
                            className="min-w-0 flex-1 bg-primary/70"
                            style={{ height: `${Math.max(6, (market.price / Math.max(...prices)) * 60)}px` }}
                            title={`${market.name}: ${formatIDR(market.price)}`}
                          />
                        ))}
                      </div>
                      <div className="mt-2 flex justify-between text-[11px] uppercase tracking-[0.08em] text-muted">
                        <span>tertinggi</span>
                        <span>terendah</span>
                      </div>
                    </div>
                  </div>
                  <div className="border-t border-line px-5 py-3">
                    <TextLink href={`/prices/${commodity?.slug}`} className="text-[11px]">
                      Lihat histori {commodity?.name}
                    </TextLink>
                  </div>
                </div>

                <div className="mt-4 border border-line bg-surface p-5">
                  <p className="label-xs">Catatan satuan</p>
                  <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                    Seluruh harga pada halaman ini menggunakan satuan{" "}
                    <span className="font-medium text-fg">{commodity?.unit_symbol}</span>. Konversi
                    hanya dilakukan jika hubungan antarunit valid; versi ini menolak perbandingan
                    lintas satuan yang tidak dapat dikonversi.
                  </p>
                </div>

                <div className="mt-4 border border-line bg-surface p-5">
                  <p className="label-xs">Kualitas data</p>
                  <div className="mt-3 space-y-2.5 text-[11.5px]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted">Observasi terbaru</span>
                      <span className="font-medium">{formatDate(latestDate)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted">Pasar dengan tanggal lebih lama</span>
                      <span className="tnum font-medium">{outdated.length}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted">Satuan seragam</span>
                      <span className="font-medium text-accent">Ya</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted">Sumber berbeda</span>
                      <span className="tnum font-medium">
                        {new Set(markets.map((market) => market.source_name)).size}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
                    Perbandingan lintas sumber dapat dipengaruhi metode survei dan waktu pengamatan
                    yang berbeda.
                  </p>
                </div>
              </aside>
            </div>

            {/* Table */}
            <section className="mt-12">
              <SectionHeader
                index="03"
                eyebrow="Rincian"
                title="Tabel perbandingan pasar"
                action={<Badge tone="outline">{markets.length} baris</Badge>}
              />
              <div className="mt-4 overflow-x-auto border border-line bg-surface">
                <table className="w-full min-w-[900px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-canvas/50">
                      {["Pasar", "Wilayah", "Harga", "vs median", "Selisih terendah", "Observasi", "Sumber"].map((header) => (
                        <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-muted first:pl-5">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {markets.map((market) => {
                      const deviation = medianPrice ? ((market.price - medianPrice) / medianPrice) * 100 : 0;
                      const vsLowest = comparison?.lowest
                        ? market.price - comparison.lowest.price
                        : 0;
                      return (
                        <tr key={market.market_id} className="border-b border-line/70 last:border-b-0 hover:bg-primary/[0.02]">
                          <td className="px-4 py-3 pl-5 text-[11.5px] font-medium">{market.market_name}</td>
                          <td className="px-4 py-3 text-[11px] text-muted">{market.region_name}</td>
                          <td className="tnum px-4 py-3 text-[12px] font-semibold">
                            {formatIDR(market.price)}
                            <span className="ml-1 text-[11px] font-normal text-muted">/{commodity?.unit_symbol}</span>
                          </td>
                          <td className="px-4 py-3">
                            <Change value={deviation} className="text-[11px]" />
                          </td>
                          <td className="tnum px-4 py-3 text-[11px] text-muted">
                            {vsLowest === 0 ? "terendah" : `+${formatIDR(vsLowest)}`}
                          </td>
                          <td className="px-4 py-3">
                            <Freshness date={market.observation_date} />
                          </td>
                          <td className="max-w-[200px] px-4 py-3 text-[11px] text-muted">
                            <span className="block truncate" title={market.source_name}>{market.source_name}</span>
                            <span className="text-[11px] uppercase tracking-[0.06em]">{market.source_type}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Multi-line */}
            <section className="mt-12">
              <SectionHeader
                index="04"
                eyebrow={`Histori ${days} hari`}
                title="Enam pasar dengan sebaran ekstrem"
                description="Tiga pasar termahal dan tiga pasar termurah pada observasi terbaru. Garis menunjukkan harga harian masing-masing pasar."
                action={<Badge tone="outline">satuan {commodity?.unit_symbol}</Badge>}
              />
              <div className="mt-4 border border-line bg-surface px-4 pt-5">
                <MarketLineChart
                  data={lineData}
                  series={lineSeries}
                  unit={commodity?.unit_symbol ?? "kg"}
                  height={320}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                {extremes.map((market, index) => (
                  <span key={market.market_id} className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: palette[index % palette.length] }} />
                    {market.market_name}
                    <span className="tnum text-[11px] text-muted/70">{formatIDR(market.price)}</span>
                  </span>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-[11.5px] text-muted">
                <p>
                  Perbedaan tanggal pengamatan dapat menyebabkan garis tidak sejajar secara waktu.
                  Data lama ditandai, bukan dihapus.
                </p>
                <Link href="/intelligence" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                  Analisis tren & anomali <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>
          </>
        )}
      </div>
    </>
  );
}
