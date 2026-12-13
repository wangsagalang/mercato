import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { SourceEditForm } from "@/components/admin/edit-forms";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { toggleSourceAction } from "@/lib/actions/admin";
import { getSources, getSourceHealth } from "@/lib/queries";
import { formatDate, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Edit Sumber" };

export default async function EditSourcePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const source = getSources().find((item) => item.id === id);
  if (!source) notFound();
  const health = getSourceHealth().find((item) => item.id === id);

  return (
    <>
      <AdminHeader
        eyebrow="Master data"
        title="Edit sumber data"
        description={source.name}
        actions={
          <Link href="/admin/sources" className="inline-flex h-9 items-center gap-1.5 border border-line-strong px-3.5 text-[11.5px] font-medium hover:border-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <SourceEditForm
            source={{
              id: source.id,
              name: source.name,
              source_type: source.source_type,
              base_url: source.base_url,
              description: source.description,
              update_frequency: source.update_frequency,
              terms_url: source.terms_url,
            }}
          />
        </div>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Status sumber</p>
              <h2 className="mt-1 text-[13px] font-semibold">Ringkasan data</h2>
            </div>
            <div className="space-y-2.5 p-5 text-[11.5px]">
              <div className="flex items-center justify-between">
                <span className="text-muted">Status</span>
                <Badge tone={source.is_active ? "forest" : "slate"}>{source.is_active ? "Aktif" : "Nonaktif"}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Observasi</span>
                <span className="tnum font-medium">{formatNumber(health?.record_count ?? 0)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Data terbaru</span>
                <span className="font-medium">{health?.latest_date ? formatDate(health.latest_date) : "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Data stale</span>
                <span className="tnum font-medium">{formatNumber(health?.stale_count ?? 0)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Tipe</span>
                <Badge tone="outline">{source.source_type}</Badge>
              </div>
            </div>
            <div className="border-t border-line p-4">
              <form action={toggleSourceAction}>
                <input type="hidden" name="id" value={source.id} />
                <button type="submit" className="h-8 w-full border border-line-strong text-[11.5px] font-medium hover:border-primary hover:text-accent">
                  {source.is_active ? "Nonaktifkan sumber" : "Aktifkan sumber"}
                </button>
              </form>
              {source.base_url && (
                <a href={source.base_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline">
                  Buka situs sumber <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div className="border border-line bg-lime-soft/40 p-4 text-[11px] leading-relaxed text-muted">
            Menonaktifkan sumber tidak menghapus data historis. Data baru dari sumber tersebut tidak
            boleh diimpor hingga sumber diaktifkan kembali.
          </div>
        </aside>
      </div>
    </>
  );
}
