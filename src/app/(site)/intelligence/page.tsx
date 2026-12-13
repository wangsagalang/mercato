import Link from "next/link";
import { ArrowUpRight, Info, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Change } from "@/components/ui/change";
import { SectionHeader, TextLink } from "@/components/ui/section";
import { CommodityMark } from "@/components/commodity-mark";
import { ForecastChart } from "@/components/charts/forecast-chart";
import { FilterSelect } from "@/components/ui/filter-select";
import { DemoNotice } from "@/components/demo-notice";
import { getIntelligenceOverview } from "@/lib/analytics";
import { getCommodities, getCommodityBySlug, getCommoditySeries } from "@/lib/queries";
import { formatDate, formatIDR, formatNumber, formatPct, todayWIB } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Intelijen Pasar",
  description: "Deteksi tren, anomali, dan estimasi harga berbasis data historis dengan batasan yang jelas.",
};

export default async function IntelligencePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const overview = getIntelligenceOverview();
  const commodities = getCommodities();
  const slug = typeof params.commodity === "string" ? params.commodity : "";
  const selectedCommodity =
    getCommodityBySlug(slug) ??
    commodities.find((item) => item.slug === "cabai-rawit-merah") ??
    commodities[0];
  const selected =
    overview.list.find((item) => item.snapshot.id === selectedCommodity?.id) ?? overview.list[0];
  const history = selected ? getCommoditySeries(selected.snapshot.id, 30) : [];
  const forecast = selected?.forecast ?? null;
  const lastForecast = forecast?.points[forecast.points.length - 1];
  const forecastDelta =
    lastForecast && selected?.snapshot.latest_avg
      ? ((lastForecast.estimate - selected.snapshot.latest_avg) / selected.snapshot.latest_avg) * 100
      : null;
  const bandWidth = lastForecast
    ? ((lastForecast.upper - lastForecast.lower) / lastForecast.estimate) * 100
    : null;

  const sortedTrends = [...overview.list].sort(
    (a, b) => Math.abs(b.trend30?.changePct ?? 0) - Math.abs(a.trend30?.changePct ?? 0),
  );

  return (
    <>
      <PageHeader
        eyebrow={`Intelijen pasar · ${formatDate(todayWIB())}`}
        title="Dari data menjadi sinyal."
        description="MERCATO menghitung arah tren, perubahan tidak biasa, dan estimasi baseline dari observasi historis. Setiap angka menyertakan periode dan tingkat ketidakpastiannya."
        meta={
          <>
            <span>{formatNumber(overview.list.length)} komoditas dianalisis</span>
            <span className="text-line-strong">·</span>
            <span>{overview.rising.length} tren naik</span>
            <span className="text-line-strong">·</span>
            <span>{overview.falling.length} tren turun</span>
            <span className="text-line-strong">·</span>
            <span>{overview.anomalies.length} anomali</span>
          </>
        }
        aside={<DemoNotice compact className="max-w-sm" />}
      />

      <div className="container-page">
        <details className="mt-4 border border-line bg-surface px-4 py-3 text-[11.5px] leading-relaxed text-muted">
          <summary className="cursor-pointer font-medium text-fg">
            Baca istilahnya dalam bahasa sederhana
          </summary>
          <dl className="mt-3 grid gap-2 sm:grid-cols-2">
            <div>
              <dt className="font-medium text-fg">Z-score</dt>
              <dd>Seberapa tidak biasa perubahan hari ini dibanding 60 hari terakhir.</dd>
            </div>
            <div>
              <dt className="font-medium text-fg">Volatilitas</dt>
              <dd>Seberapa besar harga naik-turun setiap hari.</dd>
            </div>
            <div>
              <dt className="font-medium text-fg">Baseline / estimasi</dt>
              <dd>Perkiraan garis tren, bukan janji harga besok.</dd>
            </div>
            <div>
              <dt className="font-medium text-fg">Pita 95%</dt>
              <dd>Rentang tempat 95 dari 100 kemungkinan nilai berada.</dd>
            </div>
          </dl>
        </details>

        {/* Signal strip */}
        <div className="mt-2 grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-4">
          {[
            { label: "Tren naik 30 hari", value: overview.rising.length, sub: "komoditas dengan perubahan > 1,5%" },
            { label: "Tren turun 30 hari", value: overview.falling.length, sub: "komoditas dengan perubahan < -1,5%" },
            { label: "Anomali harian", value: overview.anomalies.length, sub: "|z-score| ≥ 2 pada perubahan harian" },
            {
              label: "Volatilitas tertinggi",
              value: overview.volatile[0]?.snapshot.name ?? "—",
              sub: overview.volatile[0]
                ? `std. dev. harian ${overview.volatile[0].volatility30.toFixed(2).replace(".", ",")}%`
                : "data belum cukup",
              small: true,
            },
          ].map((item, index) => (
            <div
              key={item.label}
              className={cn(
                "px-5 py-6",
                index % 2 === 1 ? "border-l border-line" : "",
                index < 2 ? "border-b border-line lg:border-b-0" : "",
                index !== 0 ? "lg:border-l lg:border-line" : "",
              )}
            >
              <p className="label-xs">{item.label}</p>
              <p className={cn("mt-3 font-semibold leading-none tracking-[-0.04em]", item.small ? "text-[18px]" : "tnum text-[34px]")}>
                {item.value}
              </p>
              <p className="mt-2 text-[11.5px] leading-snug text-muted">{item.sub}</p>
            </div>
          ))}
        </div>

        {/* Anomalies + divergence */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <section className="min-w-0 lg:col-span-6">
            <SectionHeader
              index="01"
              eyebrow="Perlu perhatian"
              title="Anomali statistik"
              description="Perubahan harian yang berada di luar dua standar deviasi pola 60 hari terakhir."
            />
            <div className="mt-4 border border-line bg-surface">
              {overview.anomalies.map((anomaly) => (
                <Link
                  key={`${anomaly.commodity_id}-${anomaly.date}`}
                  href={`/prices/${anomaly.slug}`}
                  className="group flex items-center justify-between gap-4 border-b border-line px-5 py-3.5 last:border-b-0 hover:bg-primary/[0.02]"
                >
                  <div className="flex items-center gap-3">
                    <ShieldAlert className={cn("h-4 w-4", anomaly.direction === "up" ? "text-danger" : "text-accent")} strokeWidth={1.6} />
                    <div>
                      <p className="text-[12px] font-medium group-hover:text-accent">{anomaly.commodity_name}</p>
                      <p className="text-[11px] uppercase tracking-[0.08em] text-muted">
                        {formatDate(anomaly.date)} · z-score {anomaly.z_score.toFixed(2)} · {formatIDR(anomaly.price)}
                      </p>
                    </div>
                  </div>
                  <Change value={anomaly.change_pct} className="text-[12px]" />
                </Link>
              ))}
              {overview.anomalies.length === 0 && (
                <p className="px-5 py-10 text-center text-[12px] text-muted">
                  Tidak ada anomali yang melewati ambang pada periode analisis.
                </p>
              )}
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              Anomali statistik tidak otomatis berarti data salah. Bisa jadi perubahan pasar nyata —
              tetap perlu pemeriksaan sumber.
            </p>
          </section>

          <section className="min-w-0 lg:col-span-6">
            <SectionHeader
              index="02"
              eyebrow="Sebaran regional"
              title="Kesenjangan harga terlebar"
              description="Selisih harga tertinggi dan terendah antarpasar pada observasi terbaru."
            />
            <div className="mt-4 border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line bg-canvas/50 px-5 py-2 text-[11px] uppercase tracking-[0.1em] text-muted">
                <span>Komoditas</span>
                <span>Sebaran</span>
              </div>
              {overview.divergent.map((item) => (
                <Link
                  key={item.snapshot.id}
                  href={`/compare?commodity=${item.snapshot.slug}`}
                  className="group flex items-center justify-between gap-4 border-b border-line px-5 py-3 last:border-b-0 hover:bg-primary/[0.02]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium group-hover:text-accent">{item.snapshot.name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted">
                      {item.lowestMarket?.name} {formatIDR(item.lowestMarket?.price)} → {item.highestMarket?.name}{" "}
                      {formatIDR(item.highestMarket?.price)}
                    </p>
                  </div>
                  <span className="tnum shrink-0 text-[13px] font-semibold">{formatPct(item.regionalSpreadPct)}</span>
                </Link>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Selisih tinggi dapat mencerminkan biaya distribusi, kualitas berbeda, atau pasar yang
              tidak terhubung langsung.
            </p>
          </section>
        </div>

        {/* Forecast */}
        <section className="mt-14">
          <SectionHeader
            index="03"
            eyebrow="Estimasi baseline"
            title="Ke mana harga mungkin bergerak?"
            description="Model baseline log-linier sederhana. Bukan kepastian, dan tidak digunakan sebagai rekomendasi transaksi."
            action={
              <FilterSelect
                name="commodity"
                value={selected?.snapshot.slug ?? ""}
                options={commodities.map((item) => ({ value: item.slug, label: item.name }))}
                ariaLabel="Pilih komoditas untuk estimasi"
                className="field h-9 w-[220px] py-0 text-[12px]"
              />
            }
          />

          {selected ? (
            <div className="mt-4 grid gap-4 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-8">
                <div className="border border-line bg-surface">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                    <div className="flex items-center gap-3">
                      <CommodityMark category={selected.snapshot.category_slug} size="md" />
                      <div>
                        <p className="text-[15px] font-semibold tracking-tight">{selected.snapshot.name}</p>
                        <p className="text-[11px] uppercase tracking-[0.1em] text-muted">
                          {selected.snapshot.category_name} · per {selected.snapshot.unit_symbol}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Harga terakhir</p>
                      <p className="tnum text-[17px] font-semibold">{formatIDR(selected.snapshot.latest_avg)}</p>
                    </div>
                  </div>
                  <div className="px-3 pb-2 pt-4">
                    <ForecastChart
                      history={history}
                      forecast={forecast?.points ?? []}
                      unit={selected.snapshot.unit_symbol}
                      height={330}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
                    {[
                      { label: "Estimasi 7 hari", value: formatIDR(lastForecast?.estimate), note: `${forecastDelta !== null ? formatPct(forecastDelta) : "—"} vs terakhir` },
                      { label: "Batas bawah", value: formatIDR(lastForecast?.lower), note: "95% band" },
                      { label: "Batas atas", value: formatIDR(lastForecast?.upper), note: "95% band" },
                      { label: "Lebar pita", value: bandWidth ? `${bandWidth.toFixed(1).replace(".", ",")}%` : "—", note: "ketidakpastian" },
                    ].map((item) => (
                      <div key={item.label} className="bg-surface px-4 py-3">
                        <p className="text-[11px] uppercase tracking-[0.1em] text-muted">{item.label}</p>
                        <p className="tnum mt-1 text-[13px] font-semibold">{item.value}</p>
                        <p className="mt-0.5 text-[11px] text-muted">{item.note}</p>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-line px-5 py-3 text-[11px] leading-relaxed text-muted">
                    Data dasar: {forecast?.sampleDays ?? 0} observasi harian terakhir,{" "}
                    {formatDate(history[0]?.date)} — {formatDate(history[history.length - 1]?.date)}.
                    Metode: {forecast?.method ?? "data belum mencukupi"}.
                  </div>
                </div>
              </div>

              <aside className="min-w-0 lg:col-span-4">
                <div className="border border-line bg-surface">
                  <div className="border-b border-line px-5 py-4">
                    <p className="label-xs">Penilaian model</p>
                    <div className="mt-2 flex items-center justify-between">
                      <h3 className="text-[15px] font-semibold">Tingkat keyakinan</h3>
                      <Badge tone={forecast?.confidence === "tinggi" ? "forest" : forecast?.confidence === "sedang" ? "slate" : "clay"}>
                        {forecast?.confidence ?? "n/a"}
                      </Badge>
                    </div>
                  </div>
                  <div className="divide-y divide-line">
                    {[
                      { label: "Arah tren 30 hari", value: selected.trend30?.direction ?? "—", sub: `perubahan ${formatPct(selected.trend30?.changePct)}` },
                      { label: "Volatilitas 30 hari", value: `${selected.volatility30.toFixed(2).replace(".", ",")}%`, sub: "std. dev. perubahan harian" },
                      { label: "Sebaran wilayah", value: formatPct(selected.regionalSpreadPct), sub: "tertinggi vs terendah" },
                      { label: "Observasi model", value: `${forecast?.sampleDays ?? 0} hari`, sub: `residu ${forecast?.residualPct.toFixed(2).replace(".", ",") ?? "—"}%` },
                      {
                        label: "Backtest 7 hari",
                        value: forecast?.backtestMape !== null && forecast?.backtestMape !== undefined
                          ? `${forecast.backtestMape.toFixed(1).replace(".", ",")}% MAPE`
                          : "—",
                        sub: "out-of-sample, data contoh",
                      },
                    ].map((item) => (
                      <div key={item.label} className="flex items-start justify-between gap-3 px-5 py-3">
                        <div>
                          <p className="text-[11px] font-medium">{item.label}</p>
                          <p className="text-[11px] text-muted">{item.sub}</p>
                        </div>
                        <p className="tnum text-right text-[12px] font-semibold">{item.value}</p>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-line bg-canvas/60 px-5 py-4">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Batasan</p>
                    <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-muted">
                      <li>• Tidak memasukkan faktor cuaca, kebijakan, atau pasokan mendadak.</li>
                      <li>• Estimasi rentan bila data historis pendek atau tidak stabil.</li>
                      <li>• Bukan jaminan harga dan bukan rekomendasi jual/beli.</li>
                      <li>• Evaluasi akurasi dilakukan saat data aktual tersedia.</li>
                    </ul>
                  </div>
                  <div className="border-t border-line px-5 py-3">
                    <TextLink href={`/prices/${selected.snapshot.slug}`} className="text-[11px]">
                      Buka data historis lengkap
                    </TextLink>
                  </div>
                </div>
              </aside>
            </div>
          ) : (
            <div className="mt-4 border border-line bg-surface p-10 text-center text-[12px] text-muted">
              Data belum mencukupi untuk analisis.
            </div>
          )}
        </section>

        {/* Trend table */}
        <section className="mt-14">
          <SectionHeader
            index="04"
            eyebrow="Ringkasan"
            title="Tren seluruh komoditas"
            description="Diurutkan berdasarkan besaran perubahan rata-rata 30 hari. Hanya komoditas dengan observasi memadai yang dihitung."
            action={<Badge tone="outline">30 hari</Badge>}
          />
          <div className="mt-4 overflow-x-auto border border-line bg-surface">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas/50">
                  {["Komoditas", "Arah", "Perubahan", "Kemiringan/hari", "Volatilitas", "Sebaran wilayah", "Estimasi"].map((header) => (
                    <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-muted first:pl-5">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedTrends.map((item) => (
                  <tr key={item.snapshot.id} className="border-b border-line/70 last:border-b-0 hover:bg-primary/[0.02]">
                    <td className="px-4 py-3 pl-5">
                      <Link href={`/prices/${item.snapshot.slug}`} className="flex items-center gap-2.5">
                        <CommodityMark category={item.snapshot.category_slug} size="sm" />
                        <span className="text-[11.5px] font-medium hover:text-accent">{item.snapshot.name}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={item.trend30?.direction === "naik" ? "clay" : item.trend30?.direction === "turun" ? "forest" : "slate"}>
                        {item.trend30?.direction ?? "—"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Change value={item.trend30?.changePct} className="text-[11px]" />
                    </td>
                    <td className="tnum px-4 py-3 text-[11.5px] text-muted">
                      {item.trend30 ? `${item.trend30.slopePctPerDay > 0 ? "+" : ""}${item.trend30.slopePctPerDay.toFixed(2).replace(".", ",")}%` : "—"}
                    </td>
                    <td className="tnum px-4 py-3 text-[11.5px] text-muted">
                      {item.volatility30.toFixed(2).replace(".", ",")}%
                    </td>
                    <td className="tnum px-4 py-3 text-[11.5px] text-muted">{formatPct(item.regionalSpreadPct)}</td>
                    <td className="px-4 py-3 text-[11px] text-muted">
                      {item.forecast ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span className={cn("h-1.5 w-1.5 rounded-full", item.forecast.confidence === "tinggi" ? "bg-primary" : item.forecast.confidence === "sedang" ? "bg-warning" : "bg-danger-fill")} />
                          keyakinan {item.forecast.confidence}
                        </span>
                      ) : (
                        "data kurang"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
            <span>Perubahan dihitung dari harga rata-rata harian pada awal dan akhir periode 30 hari.</span>
            <Link href="/prices" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
              Lihat seluruh komoditas <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </section>

        {/* Methodology */}
        <section className="mt-14 border-t border-line pt-8">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <p className="label-xs text-accent">Metodologi</p>
              <h2 className="mt-3 text-[19px] font-semibold tracking-tight">Bagaimana angka dihitung</h2>
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                Rata-rata dihitung dari harga harian rata-rata pasar. Perubahan membandingkan titik
                awal dan akhir periode. Volatilitas adalah standar deviasi perubahan harian (%).
              </p>
            </div>
            <div>
              <p className="label-xs text-accent">Deteksi anomali</p>
              <h3 className="mt-3 text-[15px] font-semibold">Z-score perubahan harian</h3>
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                Perubahan harga harian dibandingkan dengan rata-rata dan standar deviasi 60 hari.
                Nilai |z| ≥ 2 ditandai sebagai tidak biasa, bukan otomatis kesalahan data.
              </p>
            </div>
            <div>
              <p className="label-xs text-accent">Estimasi</p>
              <h3 className="mt-3 text-[15px] font-semibold">Baseline yang dapat dijelaskan</h3>
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                Regresi log-linier pada maksimum 45 observasi terakhir, dengan pita 95% dari residual.
                Model tidak dijalankan jika observasi kurang dari 21 hari.
              </p>
            </div>
          </div>
          <div className="mt-6 border border-line bg-surface px-5 py-4">
            <p className="text-[11.5px] leading-relaxed text-muted">
              <span className="font-medium text-fg">Catatan penting:</span> seluruh analisis pada
              halaman ini dihitung dari dataset contoh MERCATO. Hasil tidak boleh dianggap sebagai
              prakiraan resmi atau nasihat investasi. Sumber observasi tercatat pada setiap halaman
              komoditas; laporan komunitas baru masuk setelah moderasi.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
