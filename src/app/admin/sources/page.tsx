import Link from "next/link";
import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { SourceCreateForm } from "@/components/admin/master-forms";
import { requireAdmin } from "@/lib/auth";
import { getSources, getSourceHealth } from "@/lib/queries";
import { formatDate, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Sumber Data" };

const typeTone: Record<string, "forest" | "lime" | "slate" | "clay"> = {
  official: "forest",
  community: "lime",
  manual: "slate",
  provider: "clay",
};

export default async function AdminSourcesPage() {
  await requireAdmin();
  const sources = getSources();
  const health = getSourceHealth();
  const healthMap = new Map(health.map((item) => [item.id, item]));

  return (
    <>
      <AdminHeader
        eyebrow="Master data"
        title="Sumber data"
        description="Setiap observasi harus dapat ditelusuri ke sumber. Integrasi eksternal hanya boleh menggunakan akses yang diizinkan penyedia."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-3 lg:col-span-9">
          {sources.map((source) => {
            const stats = healthMap.get(source.id);
            return (
              <div key={source.id} className="border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[14px] font-semibold tracking-tight">{source.name}</h2>
                      <Badge tone={typeTone[source.source_type] ?? "slate"}>{source.source_type}</Badge>
                      <Badge tone={source.is_active ? "outline" : "slate"}>{source.is_active ? "Aktif" : "Nonaktif"}</Badge>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-muted">{source.description ?? "—"}</p>
                  </div>
                  <div className="text-right">
                    <p className="tnum text-[18px] font-semibold">{formatNumber(stats?.record_count ?? 0)}</p>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-muted">observasi</p>
                    <Link href={`/admin/sources/${source.id}`} className="mt-2 inline-flex h-7 items-center border border-line px-2 text-[11px] font-medium hover:border-primary hover:text-accent">
                      Edit
                    </Link>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 border-t border-line pt-3 text-[11px] sm:grid-cols-4">
                  <div>
                    <p className="text-muted">Frekuensi</p>
                    <p className="mt-0.5 font-medium">{source.update_frequency ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted">Observasi terbaru</p>
                    <p className="mt-0.5 font-medium">{stats?.latest_date ? formatDate(stats.latest_date) : "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted">Data stale</p>
                    <p className="mt-0.5 font-medium">{formatNumber(stats?.stale_count ?? 0)}</p>
                  </div>
                  <div>
                    <p className="text-muted">Tautan</p>
                    <p className="mt-0.5 flex flex-wrap gap-2 font-medium">
                      {source.base_url ? (
                        <a href={source.base_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">Sumber</a>
                      ) : <span>—</span>}
                      {source.terms_url && (
                        <a href={source.terms_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">Ketentuan</a>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="min-w-0 lg:col-span-3">
          <SourceCreateForm />
          <div className="mt-4 border border-line bg-lime-soft/40 p-4 text-[11px] leading-relaxed text-muted">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Prinsip sumber</p>
            Gunakan API atau metode akses resmi. Catat URL ketentuan dan frekuensi pembaruan. Jangan
            menyalin data dari sumber yang melarang penggunaan ulang tanpa izin.
          </div>
        </div>
      </div>
    </>
  );
}
