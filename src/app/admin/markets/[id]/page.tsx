import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { MarketEditForm } from "@/components/admin/edit-forms";
import { requireAdmin } from "@/lib/auth";
import { toggleMarketAction } from "@/lib/actions/admin";
import { getAllMarketsAdmin, getRegions } from "@/lib/queries";
import { formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Edit Pasar" };

export default async function EditMarketPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const market = getAllMarketsAdmin().find((item) => item.id === id);
  if (!market) notFound();
  const regions = getRegions();

  return (
    <>
      <AdminHeader
        eyebrow="Master data"
        title="Edit pasar"
        description={`${market.name} · ${market.region_name}`}
        actions={
          <Link href="/admin/markets" className="inline-flex h-9 items-center gap-1.5 border border-line-strong px-3.5 text-[11.5px] font-medium hover:border-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <MarketEditForm
            market={{
              id: market.id,
              name: market.name,
              region_id: market.region_id,
              address: market.address,
              latitude: market.latitude,
              longitude: market.longitude,
              market_type: market.market_type,
            }}
            regions={regions.map((region) => ({ id: region.id, name: region.name }))}
          />
        </div>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Metadata</p>
              <h2 className="mt-1 text-[13px] font-semibold">Ringkasan pasar</h2>
            </div>
            <div className="space-y-3 p-5 text-[11.5px]">
              <div className="flex items-center justify-between">
                <span className="text-muted">Status</span>
                <Badge tone={market.is_active ? "forest" : "slate"}>{market.is_active ? "Aktif" : "Nonaktif"}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Observasi</span>
                <span className="tnum font-medium">{formatNumber(market.observation_count)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Slug</span>
                <span className="font-mono text-[11px]">{market.slug}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Koordinat</span>
                <span className="tnum text-right">
                  {market.latitude !== null && market.longitude !== null
                    ? `${market.latitude.toFixed(4)}, ${market.longitude.toFixed(4)}`
                    : "—"}
                </span>
              </div>
            </div>
            <div className="border-t border-line p-4">
              <form action={toggleMarketAction}>
                <input type="hidden" name="id" value={market.id} />
                <button type="submit" className="h-8 w-full border border-line-strong text-[11.5px] font-medium hover:border-primary hover:text-accent">
                  {market.is_active ? "Nonaktifkan pasar" : "Aktifkan pasar"}
                </button>
              </form>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Menonaktifkan pasar menyembunyikannya dari filter publik, tetapi observasi historis
                tetap dapat diaudit.
              </p>
            </div>
          </div>

          <div className="border border-line bg-lime-soft/40 p-4 text-[11px] leading-relaxed text-muted">
            Perubahan koordinat atau wilayah tidak mengubah observasi lama. Jika pasar berpindah
            wilayah administratif, pertimbangkan membuat pasar baru agar histori tetap akurat.
          </div>
        </aside>
      </div>
    </>
  );
}
