import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Bookmark, BookmarkCheck, Info } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Change } from "@/components/ui/change";
import { Freshness } from "@/components/ui/freshness";
import { SectionHeader, TextLink } from "@/components/ui/section";
import { CommodityMark } from "@/components/commodity-mark";
import { PriceChart } from "@/components/charts/price-chart";
import { AlertForm } from "@/components/alerts/alert-form";
import { DemoNotice } from "@/components/demo-notice";
import { getCurrentUser } from "@/lib/auth";
import { toggleWatchlistAction } from "@/lib/actions/user";
import { detectTrend } from "@/lib/analytics";
import {
  getCommodities,
  getCommodityBySlug,
  getCommodityMarketLatest,
  getCommoditySeries,
  getCommoditySnapshot,
  getCommodityStats,
  getComparison,
  getSources,
  getWatchlist,
} from "@/lib/queries";
import { formatDate, formatIDR, formatNumber, formatPct, median, relativeDate } from "@/lib/format";
import { buildQuery, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const ranges = [
  { days: 7, label: "7 hari" },
  { days: 30, label: "30 hari" },
  { days: 90, label: "90 hari" },
  { days: 180, label: "6 bulan" },
  { days: 365, label: "1 tahun" },
];

export default async function CommodityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const commodity = getCommodityBySlug(slug);
  if (!commodity) notFound();

  const daysParam = typeof query.days === "string" ? Number(query.days) : 30;
  const days = ranges.some((r) => r.days === daysParam) ? daysParam : 30;

  const series = getCommoditySeries(commodity.id, days);
  const stats = getCommodityStats(commodity.id, days);
  const markets = getCommodityMarketLatest(commodity.id);
  const snapshot = getCommoditySnapshot(commodity.slug);
  const defaultWatchMarket = [...markets].sort((a, b) => {
    const dateCompare = b.observation_date.localeCompare(a.observation_date);
    if (dateCompare !== 0) return dateCompare;
    const jakartaRank = (name: string) => (name === "DKI Jakarta" ? 0 : 1);
    const regionCompare = jakartaRank(a.region_name) - jakartaRank(b.region_name);
    if (regionCompare !== 0) return regionCompare;
    return a.market_name.localeCompare(b.market_name);
  })[0];
  const comparison = getComparison(commodity.id);
  const sources = getSources();
  const user = await getCurrentUser();
  const watchlist = user ? getWatchlist(user.id) : [];
  const watchedMarkets = new Set(
    watchlist.filter((item) => item.commodity_id === commodity.id).map((item) => item.market_id),
  );
  const related = getCommodities()
    .filter((item) => item.category_id === commodity.category_id && item.id !== commodity.id)
    .slice(0, 4);
  const trend = detectTrend(series);
  const marketPrices = markets.map((market) => market.price);
  const medianPrice = marketPrices.length ? median(marketPrices) : 0;
  const marketSources = Array.from(new Set(markets.map((market) => market.source_name)));
  const sourceDetails = sources.filter((source) => marketSources.includes(source.name));
  const latestDate = markets.reduce<string | null>(
    (latest, market) => (!latest || market.observation_date > latest ? market.observation_date : latest),
    null,
  );
  const latestCollected = markets.reduce<string | null>(
    (latest, market) => (!latest || market.collected_at > latest ? market.collected_at : latest),
    null,
  );

  return (
    <>
      <PageHeader
        breadcrumb={[
          { href: "/prices", label: "Harga" },
          { href: `/prices?category=${commodity.category_slug}`, label: commodity.category_name },
          { href: `/prices/${commodity.slug}`, label: commodity.name },
        ]}
        eyebrow={`${commodity.category_name} · harga per ${commodity.unit_symbol}`}
        title={
          <span className="flex items-center gap-4">
            <CommodityMark category={commodity.category_slug} size="lg" className="hidden sm:grid" />
            {commodity.name}
          </span>
        }
        description={commodity.description}
        meta={
          <>
            <span>{markets.length} pasar terpantau</span>
            <span className="text-line-strong">·</span>
            <span>Observasi terbaru {formatDate(latestDate)}</span>
            <span className="text-line-strong">·</span>
            <span>{marketSources.length} sumber</span>
          </>
        }
        aside={
          <div className="w-full min-w-[280px] rounded-2xl border border-line bg-surface p-5 shadow-sm lg:w-[320px]">
            <div className="flex items-center justify-between gap-2">
              <p className="label-xs">Harga rata-rata {markets.length} pasar</p>
              <Badge tone="outline">Data contoh</Badge>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="tnum text-[36px] font-semibold leading-none tracking-[-0.04em]">
                {formatIDR(snapshot?.latest_avg ?? stats?.latest)}
              </p>
              <span className="text-[11px] text-muted">/{commodity.unit_symbol}</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Change value={snapshot?.change_pct} className="text-[12px]" />
              <span className="text-[11.5px] text-muted">7 hari terakhir</span>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
              <Freshness date={latestDate} />
              <span className="text-[11px] uppercase tracking-[0.08em] text-muted">
                {formatNumber(markets.length)} pasar
              </span>
            </div>
            {defaultWatchMarket && (
              <form action={toggleWatchlistAction} className="mt-3">
                <input type="hidden" name="commodity_id" value={commodity.id} />
                <input type="hidden" name="market_id" value={defaultWatchMarket.market_id} />
                <input type="hidden" name="redirect_to" value={`/prices/${commodity.slug}`} />
                <input
                  type="hidden"
                  name="watched"
                  value={watchedMarkets.has(defaultWatchMarket.market_id) ? "0" : "1"}
                />
                <button
                  type="submit"
                  className={cn(
                    "relative inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold transition-colors after:absolute after:-inset-y-1",
                    watchedMarkets.has(defaultWatchMarket.market_id)
                      ? "bg-primary text-ivory hover:bg-primary-strong"
                      : "border border-line-strong bg-surface hover:bg-fg/5",
                  )}
                >
                  {watchedMarkets.has(defaultWatchMarket.market_id) ? (
                    <><BookmarkCheck className="h-3.5 w-3.5" /> Dipantau · {defaultWatchMarket.market_name}</>
                  ) : (
                    <><Bookmark className="h-3.5 w-3.5" /> Pantau {defaultWatchMarket.market_name}</>
                  )}
                </button>
              </form>
            )}
          </div>
        }
      />

      <div className="container-page">
        <DemoNotice compact className="mt-5" />

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <section className="min-w-0 lg:col-span-8">
            <div className="border border-line bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                <div>
                  <p className="label-xs">Histori harga</p>
                  <h2 className="mt-1 text-[16px] font-semibold tracking-tight">Pergerakan {days} hari</h2>
                </div>
                <div className="flex items-center gap-0.5 rounded-full bg-fg/[0.06] p-1">
                  {ranges.map((range) => (
                    <Link
                      key={range.days}
                      href={`/prices/${commodity.slug}${buildQuery({}, { days: range.days })}`}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors",
                        range.days === days ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
                      )}
                    >
                      {range.label}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="px-2 pb-2 pt-4">
                <PriceChart data={series} unit={commodity.unit_symbol} height={330} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Info className="h-3 w-3" /> Rata-rata harian dari {markets.length} pasar terverifikasi.
                </span>
                <span>{series.length} titik data · {formatDate(series[0]?.date)} — {formatDate(series[series.length - 1]?.date)}</span>
              </div>
            </div>

            {/* Stats */}
            <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-5">
              {[
                { label: "Rata-rata", value: formatIDR(stats?.average), note: `${days} hari` },
                { label: "Tertinggi", value: formatIDR(stats?.max), note: "harga harian" },
                { label: "Terendah", value: formatIDR(stats?.min), note: "harga harian" },
                {
                  label: "Volatilitas",
                  value: formatPct(stats?.volatility).replace("+", ""),
                  note: "std. dev. harian",
                },
                { label: "Observasi", value: formatNumber(stats?.observations), note: "hari" },
              ].map((item) => (
                <div key={item.label} className="bg-surface px-4 py-3.5">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{item.label}</p>
                  <p className="tnum mt-1.5 text-[14px] font-semibold">{item.value}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{item.note}</p>
                </div>
              ))}
            </div>

            {/* Trend interpretation */}
            <div className="mt-4 border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="label-xs">Interpretasi data</p>
                  <h3 className="mt-1.5 text-[15px] font-semibold tracking-tight">
                    {trend?.direction === "naik"
                      ? "Tren cenderung naik"
                      : trend?.direction === "turun"
                        ? "Tren cenderung turun"
                        : "Harga relatif stabil"}
                  </h3>
                </div>
                <Badge tone={trend?.direction === "naik" ? "clay" : trend?.direction === "turun" ? "forest" : "slate"}>
                  {trend?.direction ?? "n/a"}
                </Badge>
              </div>
              <p className="mt-3 max-w-2xl text-[12px] leading-relaxed text-muted">
                {trend
                  ? `Dalam ${days} hari, harga rata-rata ${trend.changePct >= 0 ? "naik" : "turun"} ${Math.abs(trend.changePct).toFixed(1).replace(".", ",")}%. Sekitar ${Math.round(trend.upDayShare * 100)}% hari pengamatan menunjukkan kenaikan atau harga tetap. Kemiringan regresi ${trend.slopePctPerDay >= 0 ? "+" : ""}${trend.slopePctPerDay.toFixed(2).replace(".", ",")}% per hari.`
                  : "Data historis belum cukup untuk menghitung tren."}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Tren merupakan deskripsi data historis, bukan prediksi. Faktor pasokan, musim, dan
                kebijakan dapat mengubah arah harga.
              </p>
              <div className="mt-4 flex flex-wrap gap-4 border-t border-line pt-3">
                <TextLink href={`/intelligence?commodity=${commodity.slug}`} className="text-[11px]">
                  Analisis lengkap & estimasi
                </TextLink>
                <TextLink href={`/compare?commodity=${commodity.slug}`} className="text-[11px]">
                  Bandingkan semua pasar
                </TextLink>
              </div>
            </div>
          </section>

          {/* Market list */}
          <aside className="lg:col-span-4">
            <div className="border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                  <p className="label-xs">Perbandingan</p>
                  <h2 className="mt-1 text-[16px] font-semibold tracking-tight">Harga per pasar</h2>
                </div>
                <Badge tone="outline">{markets.length}</Badge>
              </div>
              <div className="flex items-center justify-between border-b border-line bg-canvas/50 px-5 py-2 text-[11px] uppercase tracking-[0.1em] text-muted">
                <span>Pasar</span>
                <span>Harga · vs median</span>
              </div>
              <div className="max-h-[540px] divide-y divide-line overflow-y-auto">
                {markets.map((market) => {
                  const deviation = medianPrice ? ((market.price - medianPrice) / medianPrice) * 100 : 0;
                  const watched = watchedMarkets.has(market.market_id);
                  return (
                    <div key={market.market_id} className="px-5 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[11.5px] font-medium">{market.market_name}</p>
                          <p className="text-[11px] uppercase tracking-[0.08em] text-muted">{market.region_name}</p>
                        </div>
                        <form action={toggleWatchlistAction}>
                          <input type="hidden" name="commodity_id" value={commodity.id} />
                          <input type="hidden" name="market_id" value={market.market_id} />
                          <input type="hidden" name="redirect_to" value={`/prices/${commodity.slug}`} />
                          <input type="hidden" name="watched" value={watched ? "0" : "1"} />
                          <button
                            type="submit"
                            title={watched ? "Hapus dari watchlist" : "Tambahkan ke watchlist"}
                            className={cn(
                              "relative grid h-8 w-8 place-items-center rounded-full border transition-colors after:absolute after:-inset-2",
                              watched
                                ? "border-primary bg-primary text-ivory"
                                : "border-line bg-surface text-muted hover:border-primary hover:text-accent",
                            )}
                          >
                            {watched ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                          </button>
                        </form>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Freshness date={market.observation_date} />
                          <span className="max-w-[110px] truncate text-[11px] text-muted" title={market.source_name}>
                            {market.source_name.split(" — ")[0]}
                          </span>
                        </div>
                        <div className="text-right">
                          <p className="tnum text-[12px] font-semibold">{formatIDR(market.price)}</p>
                          <p
                            className={cn(
                              "tnum text-[11px]",
                              deviation > 1 ? "text-danger" : deviation < -1 ? "text-accent" : "text-muted",
                            )}
                          >
                            {deviation > 0 ? "+" : ""}
                            {deviation.toFixed(1).replace(".", ",")}%
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {markets.length === 0 && (
                  <p className="px-5 py-10 text-center text-[12px] text-muted">Belum ada harga pasar untuk komoditas ini.</p>
                )}
              </div>
              <div className="border-t border-line px-5 py-3 text-[11px] leading-relaxed text-muted">
                Harga terendah bukan otomatis pilihan terbaik — pertimbangkan kualitas, jarak, dan
                biaya distribusi.
              </div>
            </div>

            <div className="mt-4 border border-line bg-surface">
              <div className="border-b border-line px-5 py-3.5">
                <p className="label-xs">Notifikasi</p>
                <h2 className="mt-1 text-[14px] font-semibold">Peringatan harga</h2>
              </div>
              {user ? (
                <AlertForm
                  compact
                  commodities={[{ id: commodity.id, name: commodity.name, unit_symbol: commodity.unit_symbol }]}
                  markets={markets.map((market) => ({
                    id: market.market_id,
                    name: market.market_name,
                    region_name: market.region_name,
                  }))}
                  defaultCommodityId={commodity.id}
                  defaultMarketId={defaultWatchMarket?.market_id}
                  redirectTo={`/prices/${commodity.slug}`}
                />
              ) : (
                <div className="p-5 text-[11.5px] leading-relaxed text-muted">
                  Masuk untuk membuat peringatan harga pada komoditas ini.
                  <Link href={`/login?next=%2Fprices%2F${commodity.slug}`} className="mt-2 block font-medium text-accent hover:underline">
                    Masuk ke akun
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>

        <section className="mt-10">
          <SectionHeader
            index="—"
            eyebrow="Atribusi"
            title="Sumber & catatan data"
            description="Harga pada halaman ini berasal dari observasi terverifikasi. Sumber, tanggal, dan metode pengumpulan menentukan seberapa jauh angka dapat dibandingkan."
          />
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {sourceDetails.map((source) => (
              <div key={source.id} className="ios-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[12px] font-medium leading-snug">{source.name}</p>
                  <Badge tone="outline">{source.source_type}</Badge>
                </div>
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">{source.description ?? "—"}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted">
                  <span>{source.update_frequency}</span>
                  {source.terms_url && (
                    <a href={source.terms_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                      Ketentuan sumber <ArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
            <div className="ios-card p-5">
              <p className="label-xs text-accent">Catatan kualitas</p>
              <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-muted">
                <li>· Pembaruan terakhir {relativeDate(latestCollected)}.</li>
                <li>· Tanggal observasi dapat berbeda antarpasar; periksa penanda kesegaran.</li>
                <li>· Harga terendah bukan otomatis pilihan terbaik — pertimbangkan kualitas, jarak, dan biaya distribusi.</li>
                <li>· Data lama tetap disimpan sebagai histori, tidak dianggap harga hari ini.</li>
              </ul>
              <TextLink href="/intelligence" className="mt-3 text-[11.5px]">
                Baca metodologi lengkap
              </TextLink>
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-14">
            <SectionHeader
              index="—"
              eyebrow="Kategori sama"
              title={`Komoditas lain di ${commodity.category_name}`}
              action={<TextLink href={`/prices?category=${commodity.category_slug}`}>Lihat kategori</TextLink>}
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/prices/${item.slug}`}
                  className="group ios-card p-5 transition-[box-shadow,border-color] hover:border-line-strong hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <CommodityMark category={item.category_slug} size="md" />
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                  <p className="mt-5 text-[13px] font-medium group-hover:text-accent">{item.name}</p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-[0.08em] text-muted">
                    per {item.unit_symbol}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
