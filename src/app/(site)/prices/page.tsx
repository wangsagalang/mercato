import Link from "next/link";
import { ArrowUpRight, Search, SlidersHorizontal } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Change } from "@/components/ui/change";
import { Freshness } from "@/components/ui/freshness";
import { EmptyState, TextLink } from "@/components/ui/section";
import { CommodityMark } from "@/components/commodity-mark";
import { FilterSelect } from "@/components/ui/filter-select";
import { DemoNotice } from "@/components/demo-notice";
import { formatDate, formatIDR, formatNumber, todayWIB } from "@/lib/format";
import {
  getAllMarketLatest,
  getCategories,
  getCommodities,
  getCommoditySnapshots,
  getRegions,
  getSummary,
} from "@/lib/queries";
import { buildQuery, cn } from "@/lib/utils";
import { searchCommodities } from "@/lib/search";
import type { CommoditySnapshot } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Eksplorasi Harga",
  description: "Telusuri harga komoditas berdasarkan kategori, wilayah, dan pasar.",
};

type SortKey = "change_desc" | "change_asc" | "price_desc" | "price_asc" | "name" | "markets";

const sorts: { value: SortKey; label: string }[] = [
  { value: "change_desc", label: "Perubahan tertinggi" },
  { value: "change_asc", label: "Perubahan terendah" },
  { value: "price_desc", label: "Harga tertinggi" },
  { value: "price_asc", label: "Harga terendah" },
  { value: "markets", label: "Jumlah pasar" },
  { value: "name", label: "Nama komoditas" },
];

export default async function PricesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const category = typeof params.category === "string" ? params.category : "";
  const regionId = typeof params.region === "string" ? params.region : "";
  const sortParam = typeof params.sort === "string" ? (params.sort as SortKey) : "change_desc";
  const sort = sorts.some((s) => s.value === sortParam) ? sortParam : "change_desc";

  const categories = getCategories();
  const regions = getRegions();
  const summary = getSummary();
  const baseRows = getCommoditySnapshots();
  const commodities = getCommodities();

  let rows: CommoditySnapshot[] = baseRows;
  if (regionId) {
    const allLatest = getAllMarketLatest().filter((market) => market.region_id === regionId);
    const regionalLatest = new Map<string, typeof allLatest>();
    for (const market of allLatest) {
      const list = regionalLatest.get(market.commodity_id) ?? [];
      list.push(market);
      regionalLatest.set(market.commodity_id, list);
    }

    rows = commodities
      .map((commodity): CommoditySnapshot | null => {
        const base = baseRows.find((row) => row.id === commodity.id);
        if (!base) return null;
        const markets = regionalLatest.get(commodity.id) ?? [];
        if (!markets.length) return null;
        const prices = markets.map((m) => m.price);
        return {
          ...base,
          latest_avg: prices.reduce((a, b) => a + b, 0) / prices.length,
          latest_min: Math.min(...prices),
          latest_max: Math.max(...prices),
          market_count: markets.length,
          last_observed_at: markets.reduce(
            (latest, market) => (market.collected_at > latest ? market.collected_at : latest),
            "",
          ),
        };
      })
      .filter((row): row is CommoditySnapshot => row !== null);
  }

  if (category) rows = rows.filter((row) => row.category_slug === category);
  let relevance = new Map<string, number>();
  if (q) {
    const matches = searchCommodities(rows, q);
    relevance = new Map(matches.map((entry) => [entry.row.id, entry.score]));
    rows = matches.map((entry) => entry.row);
  }

  rows = [...rows].sort((a, b) => {
    if (q) {
      const relevanceDiff = (relevance.get(b.id) ?? 0) - (relevance.get(a.id) ?? 0);
      if (relevanceDiff !== 0) return relevanceDiff;
    }
    switch (sort) {
      case "price_desc":
        return (b.latest_avg ?? 0) - (a.latest_avg ?? 0);
      case "price_asc":
        return (a.latest_avg ?? 0) - (b.latest_avg ?? 0);
      case "change_asc":
        return (a.change_pct ?? -999) - (b.change_pct ?? -999);
      case "markets":
        return b.market_count - a.market_count;
      case "name":
        return a.name.localeCompare(b.name, "id");
      default:
        return (b.change_pct ?? -999) - (a.change_pct ?? -999);
    }
  });

  const baseQuery = { q: q || undefined, category: category || undefined, region: regionId || undefined, sort };
  const activeRegion = regions.find((region) => region.id === regionId);
  const latestDate = rows.reduce<string | null>((latest, row) => {
    const date = row.last_observed_at?.slice(0, 10) ?? null;
    if (!date) return latest;
    return !latest || date > latest ? date : latest;
  }, null);

  return (
    <>
      <PageHeader
        eyebrow={`Katalog harga · ${formatDate(todayWIB())}`}
        title="Eksplorasi harga komoditas."
        description="Cari komoditas, saring berdasarkan kategori dan wilayah, lalu lihat rentang harga antarpasar. Setiap harga terhubung ke observasi, sumber, dan tanggal pengamatan."
        meta={
          <>
            <span>{formatNumber(summary.commodity_count)} komoditas</span>
            <span className="text-line-strong">·</span>
            <span>{formatNumber(summary.observation_count)} observasi</span>
            <span className="text-line-strong">·</span>
            <span>Harga dalam Rupiah</span>
          </>
        }
        aside={<DemoNotice compact className="max-w-sm" />}
      />

      <div className="container-page">
        {/* Filters */}
        <div className="mt-2 rounded-2xl border border-line bg-surface p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <form action="/prices" method="get" className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Cari komoditas, misal: cabai, beras, telur…"
                className="field h-11 rounded-full pl-10 pr-24"
                aria-label="Cari komoditas"
              />
              {category && <input type="hidden" name="category" value={category} />}
              {regionId && <input type="hidden" name="region" value={regionId} />}
              <input type="hidden" name="sort" value={sort} />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 h-8 rounded-full bg-primary px-4 text-[12px] font-semibold text-ivory transition-colors hover:bg-primary-strong"
              >
                Cari
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                name="region"
                value={regionId}
                options={[
                  { value: "", label: "Semua wilayah" },
                  ...regions.map((region) => ({ value: region.id, label: region.name })),
                ]}
                ariaLabel="Filter wilayah"
                className="field h-11 w-full py-0 text-[13px] sm:w-[190px]"
              />
              <FilterSelect
                name="sort"
                value={sort}
                options={sorts.map((option) => ({ value: option.value, label: option.label }))}
                ariaLabel="Urutkan"
                className="field h-11 w-full py-0 text-[13px] sm:w-[190px]"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.08em] text-muted">
              <SlidersHorizontal className="h-3 w-3" /> Kategori
            </span>
            <Link
              href={`/prices${buildQuery({}, { ...baseQuery, category: undefined })}`}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[12px] transition-colors",
                !category ? "border-primary bg-primary text-ivory" : "border-line bg-surface text-muted hover:border-primary",
              )}
            >
              Semua
            </Link>
            {categories.map((item) => (
              <Link
                key={item.id}
                href={`/prices${buildQuery({}, { ...baseQuery, category: item.slug })}`}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[12px] transition-colors",
                  category === item.slug
                    ? "border-primary bg-primary text-ivory"
                    : "border-line bg-surface text-muted hover:border-primary",
                )}
              >
                {item.name}
              </Link>
            ))}
            {(q || category || regionId || sort !== "change_desc") && (
              <Link href="/prices" className="ml-1 text-[12px] font-medium text-danger underline underline-offset-2">
                Reset filter
              </Link>
            )}
          </div>
        </div>

        {/* Result meta */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <p className="text-[11.5px] text-muted">
            <span className="font-medium text-fg">{rows.length}</span> komoditas
            {activeRegion ? ` di ${activeRegion.name}` : " dari seluruh wilayah"}
            {q ? ` · pencarian “${q}”` : ""}
            {latestDate ? ` · observasi terbaru ${formatDate(latestDate)}` : ""}
          </p>
          <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.1em] text-muted">
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> terverifikasi</span>
            <span>{formatNumber(summary.market_count)} pasar</span>
          </div>
        </div>

        {/* Table */}
        {rows.length === 0 ? (
          <div className="border border-line bg-surface">
            <EmptyState
              title="Tidak ada komoditas yang cocok"
              description="Coba kata kunci lain, hapus filter kategori atau wilayah, atau reset seluruh filter."
              action={
                <Link href="/prices" className="inline-flex h-10 items-center bg-primary px-4 text-[12px] font-medium text-ivory">
                  Reset filter
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto border border-line bg-surface">
            <table className="w-full min-w-[940px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas/50">
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">Komoditas</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">Rata-rata terbaru</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">Rentang pasar</th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">Pasar</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">7 hari</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">Observasi</th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.13em] text-muted">Sumber</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="group border-b border-line/70 last:border-b-0 hover:bg-primary/[0.02]">
                    <td className="px-5 py-3.5">
                      <Link href={`/prices/${row.slug}`} className="flex items-center gap-3">
                        <CommodityMark category={row.category_slug} size="md" />
                        <div>
                          <p className="text-[13px] font-medium group-hover:text-accent">{row.name}</p>
                          <p className="text-[11px] uppercase tracking-[0.08em] text-muted">{row.category_name}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <p className="tnum text-[13px] font-semibold">{formatIDR(row.latest_avg)}</p>
                      <p className="text-[11px] text-muted">per {row.unit_symbol}</p>
                    </td>
                    <td className="tnum px-4 py-3.5 text-right text-[11px] text-muted">
                      {formatIDR(row.latest_min)} — {formatIDR(row.latest_max)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="tnum inline-block min-w-6 rounded-full bg-canvas px-2 py-0.5 text-[11.5px]">
                        {row.market_count}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Change value={row.change_pct} className="justify-end text-[11.5px]" />
                    </td>
                    <td className="px-4 py-3.5">
                      <Freshness date={row.last_observed_at?.slice(0, 10)} />
                    </td>
                    <td className="max-w-[170px] px-5 py-3.5">
                      <p className="truncate text-[11.5px] text-muted" title={row.source_names}>
                        {row.source_names}
                      </p>
                    </td>
                    <td className="px-3 py-3.5">
                      <Link href={`/prices/${row.slug}`} aria-label={`Buka ${row.name}`} className="grid h-8 w-8 place-items-center rounded-full bg-canvas text-muted transition-colors group-hover:bg-primary-soft group-hover:text-accent">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-muted">
          <p>
            Harga rata-rata = rata-rata observasi terbaru tiap pasar pada wilayah terpilih. Rentang
            menunjukkan harga pasar terendah dan tertinggi. Angka dapat berbeda dari rata-rata harian
            pada grafik histori karena cakupan pasar yang melapor berbeda.
          </p>
          <TextLink href="/compare">Bandingkan komoditas antarpasar</TextLink>
        </div>

        {/* Category overview */}
        <section className="mt-14">
          <div className="flex items-end justify-between border-b border-line pb-4">
            <div>
              <p className="label-xs text-accent">Katalog</p>
              <h2 className="mt-2 text-[22px] font-semibold tracking-[-0.025em]">Sembilan kategori pangan</h2>
            </div>
            <Badge tone="outline">{categories.length} kategori</Badge>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((item) => {
              const count = baseRows.filter((row) => row.category_slug === item.slug).length;
              return (
                <Link
                  key={item.id}
                  href={`/prices${buildQuery({}, { category: item.slug, sort })}`}
                  className="group ios-card flex flex-col justify-between gap-6 p-5 transition-[box-shadow,border-color] hover:border-line-strong hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <CommodityMark category={item.slug} size="md" />
                    <span className="tnum text-[11px] text-muted">{count} komoditas</span>
                  </div>
                  <div>
                    <h3 className="text-[14px] font-semibold group-hover:text-accent">{item.name}</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
