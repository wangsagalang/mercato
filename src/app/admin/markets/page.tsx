import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { MarketCreateForm } from "@/components/admin/master-forms";
import { requireAdmin } from "@/lib/auth";
import { toggleMarketAction } from "@/lib/actions/admin";
import { getAllMarketsAdmin, getRegions } from "@/lib/queries";
import { formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Pasar" };

const typeLabels: Record<string, string> = {
  traditional: "Tradisional",
  wholesale: "Grosir",
  modern: "Modern",
  other: "Lainnya",
};

export default async function AdminMarketsPage() {
  await requireAdmin();
  const markets = getAllMarketsAdmin();
  const regions = getRegions();
  const activeCount = markets.filter((market) => market.is_active).length;

  return (
    <>
      <AdminHeader
        eyebrow="Master data"
        title="Pasar"
        description="Kelola lokasi pasar, koordinat, dan status. Pasar nonaktif tidak muncul pada filter publik tetapi historinya tetap tersimpan."
        actions={
          <Link href="/compare" className="inline-flex h-9 items-center gap-1 border border-line-strong px-3.5 text-[11.5px] font-medium hover:border-primary">
            Perbandingan pasar <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-4 text-[11.5px] text-muted">
        <span><span className="font-medium text-fg">{markets.length}</span> total</span>
        <span><span className="font-medium text-fg">{activeCount}</span> aktif</span>
        <span><span className="font-medium text-fg">{regions.length}</span> wilayah pilot</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-9">
          <div className="overflow-x-auto border border-line bg-surface">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas/50">
                  {["Pasar", "Wilayah", "Tipe", "Koordinat", "Observasi", "Status", "Aksi"].map((header) => (
                    <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {markets.map((market) => (
                  <tr key={market.id} className="border-b border-line/70 text-[11px] last:border-b-0">
                    <td className="max-w-[220px] px-4 py-2.5 pl-5">
                      <p className="truncate font-medium" title={market.name}>{market.name}</p>
                      <p className="truncate text-[11px] text-muted" title={market.address ?? ""}>{market.address ?? "—"}</p>
                    </td>
                    <td className="px-4 py-2.5 text-muted">{market.region_name}</td>
                    <td className="px-4 py-2.5 text-muted">{typeLabels[market.market_type] ?? market.market_type}</td>
                    <td className="tnum px-4 py-2.5 text-[11px] text-muted">
                      {market.latitude !== null && market.longitude !== null
                        ? `${market.latitude.toFixed(3)}, ${market.longitude.toFixed(3)}`
                        : "—"}
                    </td>
                    <td className="tnum px-4 py-2.5">{formatNumber(market.observation_count)}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={market.is_active ? "forest" : "slate"}>{market.is_active ? "Aktif" : "Nonaktif"}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <Link href={`/admin/markets/${market.id}`} className="inline-flex h-7 items-center border border-line px-2 text-[11px] font-medium hover:border-primary hover:text-accent">
                          Edit
                        </Link>
                        <form action={toggleMarketAction}>
                          <input type="hidden" name="id" value={market.id} />
                          <button
                            type="submit"
                            className="h-7 border border-line px-2 text-[11px] font-medium transition-colors hover:border-primary hover:text-accent"
                          >
                            {market.is_active ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-3">
          <MarketCreateForm regions={regions.map((region) => ({ id: region.id, name: region.name }))} />
        </div>
      </div>
    </>
  );
}
