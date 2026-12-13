import Link from "next/link";
import { ArrowUpRight, Info } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Change } from "@/components/ui/change";
import { Freshness } from "@/components/ui/freshness";
import { Sparkline } from "@/components/ui/sparkline";
import { SectionHeader, TextLink } from "@/components/ui/section";
import { DemoNotice } from "@/components/demo-notice";
import { CommodityMark } from "@/components/commodity-mark";
import { FilterSelect } from "@/components/ui/filter-select";
import { PriceChart } from "@/components/charts/price-chart";
import {
  formatDate,
  formatIDR,
  formatNumber,
  formatPct,
  todayWIB,
} from "@/lib/format";
import {
  getAnomalies,
  getCommodities,
  getCommoditySeries,
  getCommoditySnapshots,
  getCommodityStats,
  getHighlights,
  getRecentObservations,
  getRegionalLatest,
  getSummary,
} from "@/lib/queries";
import { getComparison } from "@/lib/queries";
import { buildQuery } from "@/lib/utils";

export const dynamic = "force-dynamic";

const ranges = [
  { days: 7, label: "7H" },
  { days: 30, label: "30H" },
  { days: 90, label: "90H" },
  { days: 180, label: "6B" },
  { days: 365, label: "1T" },
];

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const commoditySlug = typeof params.commodity === "string" ? params.commodity : "cabai-rawit-merah";
  const daysParam = typeof params.days === "string" ? Number(params.days) : 30;
  const days = ranges.some((r) => r.days === daysParam) ? daysParam : 30;

  const summary = getSummary();
  const commodities = getCommodities();
  const snapshots = getCommoditySnapshots();
  const highlights = getHighlights();
  const anomalies = getAnomalies(4);
  const selected = commodities.find((c) => c.slug === commoditySlug) ?? commodities[0];
  const series = selected ? getCommoditySeries(selected.id, days) : [];
  const stats = selected ? getCommodityStats(selected.id, days) : null;
  const regional = selected ? getRegionalLatest(selected.id) : [];
  const comparison = selected ? getComparison(selected.id) : null;
  const recent = getRecentObservations(9);
  const changing = snapshots.filter((s) => (s.change_pct ?? 0) !== 0).length;

  const base = { commodity: selected?.slug, days };
  const maxRegional = Math.max(...regional.map((r) => r.average), 1);
  const regionalRows = regional.map((region) => ({
    ...region,
    diffPct:
      comparison?.medianPrice && comparison.medianPrice > 0
        ? ((region.average - comparison.medianPrice) / comparison.medianPrice) * 100
        : null,
    isLowest: region.average === Math.min(...regional.map((r) => r.average)),
  }));

  return (
    <>
      <PageHeader
        eyebrow={`Ikhtisar pasar · ${formatDate(todayWIB())}`}
        title="Kondisi pasar, hari ini."
        description="Ringkasan pergerakan harga komoditas dari pasar yang dipantau MERCATO. Gunakan filter untuk melihat komoditas dan periode tertentu."
        meta={
          <>
            <span>{formatNumber(summary.observation_count)} observasi terstruktur</span>
            <span className="text-line-strong">·</span>
            <span>{summary.source_count} sumber data</span>
            <span className="text-line-strong">·</span>
            <span>Pembaruan terakhir {formatDate(summary.latest_date)}</span>
          </>
        }
        aside={<DemoNotice compact className="max-w-sm" />}
      />

      <div className="container-page pt-2">
        {/* Summary strip */}
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 rounded-2xl border border-line bg-surface px-4 py-3 font-mono text-[11px] uppercase tracking-[0.04em] text-muted">
          <span className="text-accent">Kondisi hari ini</span>
          <span><strong className="font-medium text-fg">{formatNumber(summary.commodity_count)}</strong> komoditas</span>
          <span className="text-line-strong">·</span>
          <span><strong className="font-medium text-fg">{formatNumber(summary.market_count)}</strong> pasar</span>
          <span className="text-line-strong">·</span>
          <span><strong className="font-medium text-fg">{formatNumber(summary.today_count)}</strong> observasi hari ini</span>
          <span className="text-line-strong">·</span>
          <span><strong className="font-medium text-fg">{formatNumber(changing)}</strong> berubah 7 hari</span>
          <span className="ml-auto normal-case tracking-normal">
            9 kategori · {summary.region_count} provinsi
          </span>
        </div>

        {/* Chart + highlights */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <section className="min-w-0 lg:col-span-8">
            <div className="border border-line bg-surface">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-4">
                <div className="flex items-center gap-3">
                  {selected && <CommodityMark category={selected.category_slug} size="md" />}
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-[17px] font-semibold tracking-tight">{selected?.name}</h2>
                      <Badge tone="outline">{selected?.unit_symbol}</Badge>
                    </div>
                    <p className="mt-0.5 text-[11.5px] uppercase tracking-[0.1em] text-muted">
                      {selected?.category_name} · rata-rata {series.length} pasar
                    </p>
                  </div>
                </div>
                <FilterSelect
                  name="commodity"
                  value={selected?.slug ?? ""}
                  options={commodities.map((commodity) => ({ value: commodity.slug, label: commodity.name }))}
                  ariaLabel="Pilih komoditas"
                  className="field h-9 w-[210px] py-0 text-[12px]"
                />
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4 px-5 pt-5">
                <div>
                  <p className="label-xs">Rata-rata harian · {days} hari</p>
                  <div className="mt-1.5 flex flex-wrap items-end gap-3">
                    <p className="tnum text-[32px] font-semibold leading-none tracking-[-0.03em]">
                      {formatIDR(stats?.latest)}
                    </p>
                    <div className="pb-1">
                      <Change value={stats?.changePct} className="text-[12px]" />
                      <span className="ml-1 text-[11.5px] text-muted">vs hari sebelumnya</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 rounded-full bg-fg/[0.06] p-1">
                  {ranges.map((range) => (
                    <Link
                      key={range.days}
                      href={`/overview${buildQuery({}, { ...base, days: range.days })}`}
                      className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                        range.days === days ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg"
                      }`}
                    >
                      {range.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="px-2 pb-2 pt-3">
                <PriceChart data={series} unit={selected?.unit_symbol ?? "kg"} height={292} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Info className="h-3 w-3" />
                  Rata-rata harga harian dari pasar dengan observasi terverifikasi.
                </span>
                <span>
                  {series.length} titik observasi · {formatDate(series[series.length - 1]?.date)}
                </span>
              </div>
            </div>

            {comparison && comparison.markets.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
                {[
                  { label: "Harga terendah", value: formatIDR(comparison.lowest?.price), sub: comparison.lowest?.market_name },
                  { label: "Harga tertinggi", value: formatIDR(comparison.highest?.price), sub: comparison.highest?.market_name },
                  { label: "Median pasar", value: formatIDR(comparison.medianPrice), sub: `${comparison.markets.length} pasar` },
                  { label: "Sebaran", value: formatPct(comparison.spreadPct), sub: "tertinggi vs terendah" },
                ].map((item) => (
                  <div key={item.label} className="bg-surface px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{item.label}</p>
                    <p className="tnum mt-1.5 text-[14px] font-semibold">{item.value}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted">{item.sub}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <aside className="min-w-0 lg:col-span-4">
            <div className="ios-card p-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <p className="label-xs">Sorotan</p>
                  <h2 className="mt-1 text-[16px] font-semibold tracking-tight">Pergerakan 7 hari</h2>
                </div>
                <Link href="/intelligence" className="text-[11.5px] font-medium text-accent hover:underline">
                  Intelijen
                </Link>
              </div>

              {[
                { title: "Kenaikan tertinggi", items: highlights.gainers, tone: "up" as const },
                { title: "Penurunan terbesar", items: highlights.losers, tone: "down" as const },
              ].map((group) => (
                <div key={group.title} className="border-b border-line py-4 last:border-b-0">
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    {group.title}
                  </p>
                  <div className="space-y-3">
                    {group.items.map((item, index) => (
                      <Link
                        key={item.id}
                        href={`/prices/${item.slug}`}
                        className="group flex items-center gap-3"
                      >
                        <span className="tnum w-3 text-[11px] text-muted">{index + 1}</span>
                        <CommodityMark category={item.category_slug} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-medium group-hover:text-accent">{item.name}</p>
                          <p className="tnum text-[11px] text-muted">{formatIDR(item.latest_avg)}/{item.unit_symbol}</p>
                        </div>
                        <Change value={item.change_pct} className="text-[11px]" />
                      </Link>
                    ))}
                  </div>
                </div>
              ))}

              <div className="border-t border-line pt-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Relatif stabil
                </p>
                <div className="flex flex-wrap gap-2">
                  {highlights.stable.slice(0, 3).map((item) => (
                    <Link
                      key={item.id}
                      href={`/prices/${item.slug}`}
                      className="inline-flex items-center gap-1.5 border border-line bg-surface px-2 py-1 text-[11.5px] hover:border-primary"
                    >
                      {item.name}
                      <span className="tnum text-muted">{formatPct(item.change_pct)}</span>
                    </Link>
                  ))}
                  {highlights.stable.length === 0 && (
                    <span className="text-[11px] text-muted">Tidak ada komoditas dengan perubahan di bawah 0,6%.</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-line pt-4">
              <div className="flex items-center justify-between pb-2">
                <p className="text-[12px] font-semibold">Anomali statistik</p>
                <Badge tone="clay">{anomalies.length}</Badge>
              </div>
              <div className="divide-y divide-line">
                {anomalies.slice(0, 3).map((anomaly) => (
                  <Link
                    key={`${anomaly.commodity_id}-${anomaly.date}`}
                    href={`/prices/${anomaly.slug}`}
                    className="flex items-center justify-between gap-3 py-3 hover:bg-primary/[0.02]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-medium">{anomaly.commodity_name}</p>
                      <p className="text-[11px] uppercase tracking-[0.08em] text-muted">
                        {formatDate(anomaly.date)} · z {anomaly.z_score.toFixed(1)}
                      </p>
                    </div>
                    <Change value={anomaly.change_pct} className="text-[11px]" />
                  </Link>
                ))}
                {anomalies.length === 0 && (
                  <p className="px-5 py-6 text-[11.5px] leading-relaxed text-muted">
                    Tidak ada perubahan harian yang melewati ambang 2 standar deviasi pada periode analisis.
                  </p>
                )}
              </div>
              <div className="border-t border-line px-5 py-3">
                <TextLink href="/intelligence" className="text-[11.5px]">
                  Baca catatan metodologi
                </TextLink>
              </div>
            </div>
          </aside>
        </div>

        {/* Regional */}
        <section className="mt-14">
          <SectionHeader
            index="01"
            eyebrow="Sebaran wilayah"
            title={`Harga ${selected?.name.toLowerCase()} per wilayah`}
            description="Rata-rata harga pasar di setiap provinsi pilot pada observasi terbaru. Harga berbeda karena biaya distribusi, pasokan lokal, dan kualitas."
            action={
              <div className="hidden items-center gap-2 text-[11px] uppercase tracking-[0.1em] text-muted sm:flex">
                <span className="h-2 w-2 bg-primary" /> rata-rata
                <span className="ml-2 h-2 w-2 bg-lime ring-1 ring-primary/20" /> terendah
              </div>
            }
          />
          <div className="mt-4 border border-line bg-surface">
            {regionalRows.map((region) => (
              <div
                key={region.region_id}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b border-line px-5 py-3.5 last:border-b-0 sm:grid-cols-[160px_1fr_130px_90px]"
              >
                <div>
                  <p className="text-[12.5px] font-medium">{region.region_name}</p>
                  <p className="text-[11px] uppercase tracking-[0.08em] text-muted">{region.markets} pasar</p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="h-1.5 w-full bg-line/60">
                    <div
                      className={`h-full ${region.isLowest ? "bg-lime ring-1 ring-primary/20" : "bg-primary/70"}`}
                      style={{ width: `${Math.max(6, (region.average / maxRegional) * 100)}%` }}
                    />
                  </div>
                  <p className="tnum mt-1.5 text-[11px] text-muted">
                    {formatIDR(region.min)} — {formatIDR(region.max)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="tnum text-[13px] font-semibold">{formatIDR(region.average)}</p>
                  <p className="text-[11px] uppercase tracking-[0.08em] text-muted">rata-rata</p>
                </div>
                <div className="text-right">
                  <p className="tnum text-[11.5px] text-muted">
                    {region.diffPct === null
                      ? "—"
                      : `${region.diffPct > 0 ? "+" : ""}${region.diffPct.toFixed(1).replace(".", ",")}%`}
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.08em] text-muted">vs median</p>
                </div>
              </div>
            ))}
            {regional.length === 0 && (
              <p className="px-5 py-10 text-center text-[12px] text-muted">Belum ada data wilayah untuk komoditas ini.</p>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11.5px] text-muted">
              Satuan: {selected?.unit_symbol} · {formatNumber(regional.length)} wilayah dengan observasi terverifikasi.
            </p>
            <TextLink href={`/compare?commodity=${selected?.slug ?? ""}`} className="text-[11px]">
              Bandingkan harga semua pasar
            </TextLink>
          </div>
        </section>

        {/* Recent observations */}
        <section className="mt-14">
          <SectionHeader
            index="02"
            eyebrow="Jejak data"
            title="Observasi terbaru"
            description="Sembilan baris terakhir yang masuk ke dataset publik, lengkap dengan sumber dan waktu pengamatan."
            action={<TextLink href="/prices">Eksplorasi semua harga</TextLink>}
          />
          <div className="mt-4 overflow-x-auto border border-line bg-surface">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas/50">
                  {["Komoditas", "Pasar", "Wilayah", "Harga", "Observasi", "Sumber", "Status"].map((header) => (
                    <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((row) => (
                  <tr key={row.id} className="border-b border-line/70 text-[11.5px] last:border-b-0 hover:bg-primary/[0.02]">
                    <td className="px-4 py-3">
                      <Link href={`/prices/${row.commodity_slug}`} className="font-medium hover:text-accent">
                        {row.commodity_name}
                      </Link>
                      <span className="ml-1.5 text-[11px] text-muted">/{row.unit_symbol}</span>
                    </td>
                    <td className="px-4 py-3 text-muted">{row.market_name}</td>
                    <td className="px-4 py-3 text-muted">{row.region_name}</td>
                    <td className="tnum px-4 py-3 font-medium">{formatIDR(row.price)}</td>
                    <td className="px-4 py-3">
                      <Freshness date={row.observation_date} />
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-3 text-[11.5px] text-muted" title={row.source_name}>
                      {row.source_name}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={row.verification_status === "verified" ? "forest" : "clay"}>
                        {row.verification_status === "verified" ? "Terverifikasi" : row.verification_status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Method note */}
        <section className="mt-12 grid gap-6 border-t border-line pt-6 md:grid-cols-[1fr_1fr_auto] md:items-start">
          <div>
            <p className="label-xs">Metode ringkas</p>
            <p className="mt-2 max-w-sm text-[11.5px] leading-relaxed text-muted">
              Rata-rata nasional = rata-rata harga terbaru per pasar, bukan rata-rata seluruh baris
              historis. Grafik menampilkan rata-rata harian; angkanya dapat berbeda dari rata-rata
              terbaru per pasar karena pasar yang melapor pada tanggal tersebut tidak selalu sama.
              Perubahan 7 hari membandingkan observasi terdekat tujuh hari sebelumnya di pasar yang sama.
            </p>
          </div>
          <div>
            <p className="label-xs">Status data</p>
            <p className="mt-2 max-w-sm text-[11.5px] leading-relaxed text-muted">
              Observasi berlabel <span className="font-medium text-fg">terverifikasi</span> telah melewati
              validasi struktur dan sumber. Data lama tidak ditampilkan sebagai harga hari ini — lihat
              penanda kesegaran di setiap baris.
            </p>
          </div>
          <Link href="/intelligence" className="inline-flex h-10 items-center gap-1.5 self-start border border-line-strong px-4 text-[11.5px] font-medium hover:border-primary">
            Metodologi lengkap <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>
    </>
  );
}
