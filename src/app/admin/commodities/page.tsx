import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { CommodityMark } from "@/components/commodity-mark";
import { CommodityCreateForm } from "@/components/admin/master-forms";
import { requireAdmin } from "@/lib/auth";
import { toggleCommodityAction } from "@/lib/actions/admin";
import { getAllCommoditiesAdmin, getCategories, getUnits } from "@/lib/queries";
import { formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Komoditas" };

export default async function AdminCommoditiesPage() {
  await requireAdmin();
  const commodities = getAllCommoditiesAdmin();
  const categories = getCategories();
  const units = getUnits();
  const activeCount = commodities.filter((commodity) => commodity.is_active).length;

  return (
    <>
      <AdminHeader
        eyebrow="Master data"
        title="Komoditas"
        description="Kelola katalog komoditas, kategori, dan satuan acuan. Menonaktifkan komoditas menyembunyikannya dari halaman publik tanpa menghapus histori."
        actions={
          <Link href="/prices" className="inline-flex h-9 items-center gap-1 border border-line-strong px-3.5 text-[11.5px] font-medium hover:border-primary">
            Lihat katalog <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-4 text-[11.5px] text-muted">
        <span><span className="font-medium text-fg">{commodities.length}</span> total</span>
        <span><span className="font-medium text-fg">{activeCount}</span> aktif</span>
        <span><span className="font-medium text-fg">{categories.length}</span> kategori</span>
        <span><span className="font-medium text-fg">{units.length}</span> satuan</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-9">
          <div className="overflow-x-auto border border-line bg-surface">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas/50">
                  {["Komoditas", "Kategori", "Satuan", "Observasi", "Status", "Aksi"].map((header) => (
                    <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {commodities.map((commodity) => (
                  <tr key={commodity.id} className="border-b border-line/70 text-[11px] last:border-b-0">
                    <td className="px-4 py-2.5 pl-5">
                      <div className="flex items-center gap-2.5">
                        <CommodityMark category={commodity.category_slug} size="sm" />
                        <div>
                          <p className="font-medium">{commodity.name}</p>
                          <p className="font-mono text-[11px] text-muted">{commodity.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-muted">{commodity.category_name}</td>
                    <td className="px-4 py-2.5">{commodity.unit_symbol}</td>
                    <td className="tnum px-4 py-2.5">{formatNumber(commodity.observation_count)}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={commodity.is_active ? "forest" : "slate"}>
                        {commodity.is_active ? "Aktif" : "Arsip"}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <form action={toggleCommodityAction}>
                        <input type="hidden" name="id" value={commodity.id} />
                        <button
                          type="submit"
                          className="h-7 border border-line px-2 text-[11px] font-medium transition-colors hover:border-primary hover:text-accent"
                        >
                          {commodity.is_active ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Menghapus komoditas belum tersedia pada versi ini untuk menjaga integritas observasi.
            Gunakan arsip agar data historis tetap dapat diaudit.
          </p>
        </div>

        <div className="min-w-0 lg:col-span-3">
          <CommodityCreateForm
            categories={categories.map((category) => ({ id: category.id, name: category.name }))}
            units={units.map((unit) => ({ id: unit.id, name: unit.name, symbol: unit.symbol }))}
          />
        </div>
      </div>
    </>
  );
}
