import Link from "next/link";
import { ArrowUpRight, FileUp, Search } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { Freshness } from "@/components/ui/freshness";
import { requireAdmin } from "@/lib/auth";
import { getCommodities, getMarkets, getObservations, getSources } from "@/lib/queries";
import { formatDate, formatIDR, formatNumber } from "@/lib/format";
import { buildQuery } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Data Harga" };

export default async function AdminPricesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const commoditySlug = typeof params.commodity === "string" ? params.commodity : "";
  const marketId = typeof params.market === "string" ? params.market : "";
  const sourceId = typeof params.source === "string" ? params.source : "";
  const from = typeof params.from === "string" ? params.from : "";
  const to = typeof params.to === "string" ? params.to : "";
  const page = Math.max(1, Number(typeof params.page === "string" ? params.page : "1") || 1);

  const commodities = getCommodities();
  const markets = getMarkets();
  const sources = getSources();
  const { rows, total, pageSize } = getObservations({
    commoditySlug: commoditySlug || undefined,
    marketId: marketId || undefined,
    sourceId: sourceId || undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    pageSize: 25,
  });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const baseQuery = { commodity: commoditySlug, market: marketId, source: sourceId, from, to };
  const hasFilters = Boolean(commoditySlug || marketId || sourceId || from || to);

  return (
    <>
      <AdminHeader
        eyebrow="Data management"
        title="Data harga"
        description="Seluruh observasi harga. Setiap perubahan dan penghapusan memerlukan alasan dan tercatat pada audit log."
        actions={
          <>
            <Link href="/admin/import" className="inline-flex h-9 items-center gap-1.5 bg-primary px-3.5 text-[11.5px] font-medium text-ivory hover:bg-band">
              <FileUp className="h-3.5 w-3.5" /> Impor CSV
            </Link>
            <Link href="/prices" className="inline-flex h-9 items-center gap-1 border border-line-strong px-3.5 text-[11.5px] font-medium hover:border-primary">
              Lihat publik <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      <form action="/admin/prices" method="get" className="border border-line bg-surface p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="commodity" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Komoditas</label>
            <select id="commodity" name="commodity" defaultValue={commoditySlug} className="field h-9 py-0 text-[11.5px]">
              <option value="">Semua</option>
              {commodities.map((commodity) => (
                <option key={commodity.id} value={commodity.slug}>{commodity.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="market" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Pasar</label>
            <select id="market" name="market" defaultValue={marketId} className="field h-9 py-0 text-[11.5px]">
              <option value="">Semua</option>
              {markets.map((market) => (
                <option key={market.id} value={market.id}>{market.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="source" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Sumber</label>
            <select id="source" name="source" defaultValue={sourceId} className="field h-9 py-0 text-[11.5px]">
              <option value="">Semua</option>
              {sources.map((source) => (
                <option key={source.id} value={source.id}>{source.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="from" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Dari</label>
            <input id="from" type="date" name="from" defaultValue={from} className="field h-9 text-[11.5px]" />
          </div>
          <div>
            <label htmlFor="to" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Sampai</label>
            <input id="to" type="date" name="to" defaultValue={to} className="field h-9 text-[11.5px]" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button type="submit" className="inline-flex h-8 items-center gap-1.5 bg-primary px-3 text-[11px] font-medium text-ivory hover:bg-band">
              <Search className="h-3 w-3" /> Terapkan
            </button>
            {hasFilters && (
              <Link href="/admin/prices" className="text-[11.5px] text-danger underline underline-offset-2">
                Reset filter
              </Link>
            )}
          </div>
          <p className="text-[11.5px] text-muted">
            {formatNumber(total)} observasi · halaman {page} dari {totalPages}
          </p>
        </div>
      </form>

      <div className="mt-4 overflow-x-auto border border-line bg-surface">
        <table className="w-full min-w-[980px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-canvas/50">
              {["Tanggal", "Komoditas", "Pasar", "Harga", "Sumber", "Status", "Aksi"].map((header) => (
                <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-line/70 text-[11px] last:border-b-0 hover:bg-primary/[0.02]">
                <td className="px-4 py-2.5 pl-5">
                  <p className="tnum">{formatDate(row.observation_date)}</p>
                  <Freshness date={row.observation_date} className="text-[11px]" />
                </td>
                <td className="px-4 py-2.5">
                  <p className="font-medium">{row.commodity_name}</p>
                  <p className="text-[11px] uppercase tracking-[0.06em] text-muted">per {row.unit_symbol}</p>
                </td>
                <td className="max-w-[220px] px-4 py-2.5">
                  <p className="truncate text-muted" title={`${row.market_name} — ${row.region_name}`}>{row.market_name}</p>
                  <p className="text-[11px] text-muted">{row.region_name}</p>
                </td>
                <td className="tnum px-4 py-2.5 font-medium">{formatIDR(row.price)}</td>
                <td className="max-w-[200px] px-4 py-2.5">
                  <p className="truncate text-[11px]" title={row.source_name}>{row.source_name}</p>
                  <p className="text-[11px] uppercase tracking-[0.06em] text-muted">{row.source_type}</p>
                </td>
                <td className="px-4 py-2.5">
                  <Badge tone={row.verification_status === "verified" ? "forest" : "clay"}>{row.verification_status}</Badge>
                </td>
                <td className="px-4 py-2.5">
                  <Link href={`/admin/prices/${row.id}`} className="inline-flex h-7 items-center border border-line px-2 text-[11px] font-medium hover:border-primary hover:text-accent">
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-[11.5px] text-muted">
                  Tidak ada observasi yang cocok dengan filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-muted">
            Menampilkan {formatNumber((page - 1) * pageSize + 1)}–{formatNumber(Math.min(page * pageSize, total))} dari {formatNumber(total)}
          </p>
          <div className="flex items-center gap-1">
            <Link
              href={`/admin/prices${buildQuery({}, { ...baseQuery, page: Math.max(1, page - 1) })}`}
              className={`inline-flex h-8 items-center border border-line px-3 text-[11.5px] ${page <= 1 ? "pointer-events-none opacity-40" : "hover:border-primary"}`}
            >
              Sebelumnya
            </Link>
            {Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
              const start = Math.max(1, Math.min(page - 2, totalPages - 4));
              const pageNumber = start + index;
              if (pageNumber > totalPages) return null;
              return (
                <Link
                  key={pageNumber}
                  href={`/admin/prices${buildQuery({}, { ...baseQuery, page: pageNumber })}`}
                  className={`tnum inline-flex h-8 w-8 items-center justify-center border text-[11.5px] ${pageNumber === page ? "border-primary bg-primary text-ivory" : "border-line hover:border-primary"}`}
                >
                  {pageNumber}
                </Link>
              );
            })}
            <Link
              href={`/admin/prices${buildQuery({}, { ...baseQuery, page: Math.min(totalPages, page + 1) })}`}
              className={`inline-flex h-8 items-center border border-line px-3 text-[11.5px] ${page >= totalPages ? "pointer-events-none opacity-40" : "hover:border-primary"}`}
            >
              Berikutnya
            </Link>
          </div>
        </div>
      )}

      <p className="mt-4 text-[11px] leading-relaxed text-muted">
        Catatan: observasi yang diubah mempertahankan jejak nilai lama pada audit log. Hapus hanya
        jika data terbukti tidak valid atau duplikat.
      </p>
    </>
  );
}
