import Link from "next/link";
import { Activity, ArrowUpRight, CircleCheck, Clock, Database, FileUp, ShieldAlert } from "lucide-react";
import { AdminHeader, AdminStatStrip } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import {
  getAuditLogs,
  getDailyVolume,
  getFreshnessBreakdown,
  getRecentImports,
  getSourceHealth,
} from "@/lib/queries";
import { formatDate, formatDateTime, formatNumber, relativeDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Pipeline" };

const steps = [
  { title: "Sumber", copy: "Resmi, komunitas, manual, penyedia." },
  { title: "Koleksi", copy: "Seed, CSV, input admin, connector modular." },
  { title: "Validasi", copy: "Field, rentang, tanggal, satuan." },
  { title: "Normalisasi", copy: "Slug, wilayah, unit, status." },
  { title: "Deduplikasi", copy: "Unique index per sumber & tanggal." },
  { title: "Dataset", copy: "price_observations + atribusi." },
  { title: "Analitik", copy: "Tren, anomali, estimasi." },
];

const actionLabels: Record<string, string> = {
  "price.import": "Impor CSV",
  "price.update": "Koreksi harga",
  "price.delete": "Penghapusan harga",
  "community.approve": "Persetujuan laporan",
  "community.reject": "Penolakan laporan",
  "seed.initial_dataset": "Seed dataset",
  "commodity.create": "Komoditas baru",
  "market.create": "Pasar baru",
  "source.create": "Sumber baru",
};

export default async function PipelinePage() {
  await requireAdmin();
  const sources = getSourceHealth();
  const freshness = getFreshnessBreakdown();
  const imports = getRecentImports(8);
  const audit = getAuditLogs(12);
  const volume = getDailyVolume(14);
  const maxVolume = Math.max(...volume.map((item) => item.count), 1);
  const total = freshness.reduce((sum, item) => sum + item.count, 0) || 1;
  const stale = freshness.find((item) => item.freshness_status === "stale")?.count ?? 0;

  return (
    <>
      <AdminHeader
        eyebrow="System monitoring"
        title="Pipeline data"
        description="Status sumber, volume observasi, dan jejak aktivitas. Connector eksternal belum diaktifkan pada versi ini."
        actions={
          <Link href="/admin/import" className="inline-flex h-9 items-center gap-1.5 bg-primary px-3.5 text-[11.5px] font-medium text-ivory hover:bg-band">
            <FileUp className="h-3.5 w-3.5" /> Impor data
          </Link>
        }
      />

      <AdminStatStrip
        items={[
          { label: "Sumber aktif", value: sources.filter((source) => source.is_active).length, sub: "resmi, komunitas, manual" },
          { label: "Observasi", value: formatNumber(total), sub: "seluruh dataset" },
          { label: "Data stale", value: formatNumber(stale), sub: `${Math.round((stale / total) * 100)}% dari total` },
          { label: "Error tercatat", value: 0, sub: "tidak ada log error pada sesi ini" },
        ]}
      />

      <div className="mt-6 border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <p className="label-xs">Arsitektur</p>
            <h2 className="mt-1 text-[14px] font-semibold">Alur data MERCATO</h2>
          </div>
          <Badge tone="lime">manual + CSV</Badge>
        </div>
        <div className="grid gap-px overflow-x-auto bg-line md:grid-cols-7">
          {steps.map((step, index) => (
            <div key={step.title} className="min-w-[140px] bg-surface px-4 py-4">
              <div className="flex items-center justify-between">
                <span className="tnum text-[11px] text-accent">{String(index + 1).padStart(2, "0")}</span>
                {index === steps.length - 1 ? (
                  <CircleCheck className="h-3 w-3 text-accent" />
                ) : (
                  <span className="h-px w-4 bg-line-strong" />
                )}
              </div>
              <p className="mt-3 text-[11.5px] font-semibold">{step.title}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{step.copy}</p>
            </div>
          ))}
        </div>
        <p className="border-t border-line px-5 py-2.5 text-[11px] leading-relaxed text-muted">
          Scheduler dan retry eksternal belum berjalan. Data pada demo dimuat melalui seed, impor CSV,
          dan moderasi laporan komunitas. Connector resmi memerlukan verifikasi akses dan ketentuan.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-8">
          <div className="border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Database className="h-3.5 w-3.5 text-accent" />
                <h2 className="text-[13px] font-semibold">Status sumber</h2>
              </div>
              <Link href="/admin/sources" className="text-[11px] font-medium text-accent hover:underline">Kelola</Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas/50">
                    {["Sumber", "Tipe", "Baris", "Terbaru", "Kesehatan"].map((header) => (
                      <th key={header} className="px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sources.map((source) => {
                    const days = source.latest_date
                      ? Math.round((Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`) - Date.parse(`${source.latest_date}T00:00:00Z`)) / 86_400_000)
                      : null;
                    const health =
                      days === null ? "kosong" : days <= 2 ? "sehat" : days <= 7 ? "terlambat" : "stale";
                    return (
                      <tr key={source.id} className="border-b border-line/70 text-[11.5px] last:border-b-0">
                        <td className="max-w-[260px] px-4 py-2.5 pl-5">
                          <p className="truncate font-medium" title={source.name}>{source.name}</p>
                          <p className="text-[11px] text-muted">{source.update_frequency ?? "—"}</p>
                        </td>
                        <td className="px-4 py-2.5"><Badge tone="outline">{source.source_type}</Badge></td>
                        <td className="tnum px-4 py-2.5">{formatNumber(source.record_count)}</td>
                        <td className="px-4 py-2.5 text-muted">{source.latest_date ? formatDate(source.latest_date) : "—"}</td>
                        <td className="px-4 py-2.5">
                          <span className={cn(
                            "inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.08em]",
                            health === "sehat" ? "text-accent" : health === "kosong" ? "text-muted" : "text-danger",
                          )}>
                            <span className={cn("h-1.5 w-1.5 rounded-full", health === "sehat" ? "bg-primary" : health === "kosong" ? "bg-line-strong" : "bg-danger-fill")} />
                            {health}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-[13px] font-semibold">Volume observasi 14 hari</h2>
              <span className="text-[11px] uppercase tracking-[0.1em] text-muted">baris masuk</span>
            </div>
            <div className="flex h-[150px] items-end gap-2 px-5 pb-4 pt-6">
              {[...volume].reverse().map((item) => (
                <div key={item.observation_date} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5">
                  <span className="tnum text-[11px] text-muted opacity-0 transition-opacity group-hover:opacity-100">{item.count}</span>
                  <div
                    className="w-full bg-primary/70 transition-colors group-hover:bg-primary"
                    style={{ height: `${Math.max(4, (item.count / maxVolume) * 90)}px` }}
                    title={`${formatDate(item.observation_date)}: ${item.count} baris`}
                  />
                  <span className="text-[8px] text-muted">{item.observation_date.slice(8, 10)}/{item.observation_date.slice(5, 7)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <p className="label-xs">Kesegaran</p>
              <h2 className="mt-1 text-[13px] font-semibold">Distribusi status</h2>
            </div>
            <div className="space-y-4 p-5">
              {[
                { key: "fresh", label: "Fresh", color: "bg-primary" },
                { key: "recent", label: "Recent", color: "bg-warning" },
                { key: "stale", label: "Stale", color: "bg-danger-fill" },
              ].map((item) => {
                const count = freshness.find((entry) => entry.freshness_status === item.key)?.count ?? 0;
                return (
                  <div key={item.key}>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-muted">{item.label}</span>
                      <span className="tnum font-medium">{formatNumber(count)}</span>
                    </div>
                    <div className="h-1.5 bg-line/60">
                      <div className={cn("h-full", item.color)} style={{ width: `${Math.max(1, (count / total) * 100)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-accent" />
                <h2 className="text-[13px] font-semibold">Impor terakhir</h2>
              </div>
            </div>
            <div className="divide-y divide-line">
              {imports.map((item) => (
                <div key={item.id} className="px-5 py-2.5">
                  <p className="text-[11.5px] font-medium">{item.actor_name ?? "sistem"}</p>
                  <p className="mt-0.5 text-[11px] text-muted" title={formatDateTime(item.created_at)}>{relativeDate(item.created_at)}</p>
                </div>
              ))}
              {imports.length === 0 && <p className="px-5 py-4 text-[11px] text-muted">Belum ada impor.</p>}
            </div>
          </div>

          <div className="border border-line bg-lime-soft/40 p-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-3.5 w-3.5 text-accent" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Pemantauan</p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Halaman ini menggambarkan status statis dari database lokal. Untuk produksi, tambahkan
              scheduled jobs, structured logging, retry terbatas, dan alerting pada kegagalan sumber.
            </p>
          </div>
        </aside>
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-accent" />
            <h2 className="text-[14px] font-semibold">Aktivitas pipeline &amp; moderasi</h2>
          </div>
          <Link href="/admin" className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline">
            Ringkasan <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="mt-3 divide-y divide-line border border-line bg-surface">
          {audit.map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-[11.5px]">
              <div className="flex items-center gap-3">
                <span className="h-1 w-1 rounded-full bg-primary" />
                <span className="font-medium">{actionLabels[entry.action] ?? entry.action}</span>
                <span className="text-muted">{entry.actor_name ?? "sistem"}</span>
              </div>
              <span className="text-[11px] text-muted">{formatDateTime(entry.created_at)}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
