import Link from "next/link";
import { ArrowUpRight, ClipboardCheck, Database, FileUp, Plus, ShieldAlert } from "lucide-react";
import { AdminHeader, AdminStatStrip } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import {
  getAdminStats,
  getAuditLogs,
  getFreshnessBreakdown,
  getRecentImports,
  getSourceHealth,
  getSubmissions,
} from "@/lib/queries";
import { formatDate, formatDateTime, formatIDR, formatNumber, relativeDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Ringkasan" };

const actionLabels: Record<string, string> = {
  "price.update": "Harga diperbarui",
  "price.delete": "Harga dihapus",
  "price.import": "Impor CSV",
  "commodity.create": "Komoditas ditambahkan",
  "commodity.activate": "Komoditas diaktifkan",
  "commodity.deactivate": "Komoditas dinonaktifkan",
  "market.create": "Pasar ditambahkan",
  "market.activate": "Pasar diaktifkan",
  "market.deactivate": "Pasar dinonaktifkan",
  "community.submit": "Laporan komunitas",
  "community.approve": "Laporan disetujui",
  "community.reject": "Laporan ditolak",
  "user.role_update": "Role pengguna diubah",
  "user.register": "Pengguna baru",
  "seed.initial_dataset": "Seed dataset awal",
  "source.create": "Sumber ditambahkan",
};

export default async function AdminOverviewPage() {
  await requireAdmin();
  const stats = getAdminStats();
  const freshness = getFreshnessBreakdown();
  const sources = getSourceHealth();
  const pending = getSubmissions("pending").slice(0, 4);
  const audit = getAuditLogs(8);
  const imports = getRecentImports(3);
  const freshnessMap = Object.fromEntries(freshness.map((item) => [item.freshness_status, item.count]));
  const totalFreshness = freshness.reduce((sum, item) => sum + item.count, 0) || 1;

  return (
    <>
      <AdminHeader
        eyebrow="Ringkasan admin"
        title="Ringkasan operasional"
        description="Status data, antrean moderasi, dan aktivitas terbaru platform."
        actions={
          <>
            <Link href="/admin/import" className="inline-flex h-9 items-center gap-1.5 bg-primary px-3.5 text-[11.5px] font-medium text-ivory hover:bg-band">
              <FileUp className="h-3.5 w-3.5" /> Impor CSV
            </Link>
            <Link href="/admin/moderation" className="inline-flex h-9 items-center gap-1.5 border border-line-strong px-3.5 text-[11.5px] font-medium hover:border-primary">
              Moderasi {stats.pendingSubmissions > 0 && <span className="tnum bg-danger-fill px-1 text-[11px] text-white">{stats.pendingSubmissions}</span>}
            </Link>
          </>
        }
      />

      <AdminStatStrip
        items={[
          { label: "Total observasi", value: formatNumber(stats.observation_count), sub: `${formatNumber(stats.today_count)} hari ini` },
          { label: "Komoditas aktif", value: stats.commodity_count, sub: "9 kategori" },
          { label: "Pasar aktif", value: stats.market_count, sub: `${stats.region_count} provinsi` },
          { label: "Menunggu moderasi", value: stats.pendingSubmissions, sub: `${stats.staleRecords} record stale` },
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-8">
          <div className="border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div>
                <p className="label-xs">Kesehatan data</p>
                <h2 className="mt-1 text-[15px] font-semibold">Kesegaran observasi</h2>
              </div>
              <Badge tone="outline">{formatNumber(totalFreshness)} baris</Badge>
            </div>
            <div className="grid gap-6 p-5 sm:grid-cols-[1.2fr_1fr]">
              <div className="space-y-4">
                {[
                  { key: "fresh", label: "Fresh (≤1 hari)", color: "bg-primary" },
                  { key: "recent", label: "Recent (2–7 hari)", color: "bg-warning" },
                  { key: "stale", label: "Stale (>7 hari)", color: "bg-danger-fill" },
                ].map((item) => {
                  const count = freshnessMap[item.key] ?? 0;
                  const pct = Math.round((count / totalFreshness) * 100);
                  return (
                    <div key={item.key}>
                      <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                        <span className="flex items-center gap-1.5 text-muted">
                          <span className={cn("h-1.5 w-1.5 rounded-full", item.color)} /> {item.label}
                        </span>
                        <span className="tnum font-medium">{formatNumber(count)} · {pct}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-line/60">
                        <div className={cn("h-full", item.color)} style={{ width: `${Math.max(1, pct)}%` }} />
                      </div>
                    </div>
                  );
                })}
                <p className="border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
                  Data berstatus stale tetap disimpan untuk histori, tetapi ditandai pada antarmuka
                  dan tidak dianggap sebagai harga terkini.
                </p>
              </div>

              <div className="space-y-3 border-t border-line pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Impor terakhir</p>
                {imports.map((item) => {
                  let parsed: Record<string, unknown> = {};
                  try {
                    parsed = item.new_values ? JSON.parse(item.new_values) : {};
                  } catch {
                    parsed = {};
                  }
                  return (
                    <div key={item.id} className="text-[11.5px] leading-relaxed">
                      <p className="font-medium">{formatNumber(Number(parsed.inserted ?? 0))} baris masuk</p>
                      <p className="text-muted">
                        {formatNumber(Number(parsed.duplicates ?? 0))} duplikat · {formatNumber(Number(parsed.rejected ?? 0))} ditolak · {relativeDate(item.created_at)}
                      </p>
                    </div>
                  );
                })}
                {imports.length === 0 && <p className="text-[11.5px] text-muted">Belum ada impor CSV tercatat.</p>}
                <Link href="/admin/import" className="inline-flex items-center gap-1 pt-1 text-[11.5px] font-medium text-accent hover:underline">
                  Buka impor <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-[13px] font-semibold">Status sumber data</h2>
              <Link href="/admin/sources" className="text-[11px] font-medium text-accent hover:underline">Kelola</Link>
            </div>
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas/50">
                  {["Sumber", "Tipe", "Baris", "Observasi terbaru", "Stale"].map((header) => (
                    <th key={header} className="px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sources.map((source) => (
                  <tr key={source.id} className="border-b border-line/70 text-[11px] last:border-b-0">
                    <td className="max-w-[280px] px-4 py-2.5 pl-5">
                      <p className="truncate font-medium" title={source.name}>{source.name}</p>
                      <p className="text-[11px] text-muted">{source.update_frequency ?? "—"}</p>
                    </td>
                    <td className="px-4 py-2.5"><Badge tone="outline">{source.source_type}</Badge></td>
                    <td className="tnum px-4 py-2.5">{formatNumber(source.record_count)}</td>
                    <td className="px-4 py-2.5 text-muted">
                      {source.latest_date ? formatDate(source.latest_date) : "—"}
                    </td>
                    <td className="tnum px-4 py-2.5">{formatNumber(source.stale_count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-3.5 w-3.5 text-accent" />
                <p className="text-[12px] font-semibold">Antrean moderasi</p>
              </div>
              <Badge tone={stats.pendingSubmissions > 0 ? "clay" : "outline"}>{stats.pendingSubmissions}</Badge>
            </div>
            <div className="divide-y divide-line">
              {pending.map((submission) => (
                <Link key={submission.id} href="/admin/moderation" className="block px-5 py-3 hover:bg-primary/[0.02]">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11.5px] font-medium">{submission.commodity_name}</p>
                    <p className="tnum text-[11px]">{formatIDR(submission.price)}</p>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {submission.market_name} · {submission.user_name} · {formatDate(submission.observation_date)}
                  </p>
                </Link>
              ))}
              {pending.length === 0 && (
                <p className="px-5 py-6 text-[11px] leading-relaxed text-muted">Antrean bersih. Tidak ada laporan menunggu.</p>
              )}
            </div>
            <div className="border-t border-line px-5 py-3">
              <Link href="/admin/moderation" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:underline">
                Buka pusat moderasi <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          <div className="border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <p className="text-[12px] font-semibold">Aksi cepat</p>
              <Plus className="h-3.5 w-3.5 text-muted" />
            </div>
            <div className="grid grid-cols-2 gap-px bg-line">
              {[
                { href: "/admin/prices", label: "Kelola harga", icon: Database },
                { href: "/admin/commodities", label: "Komoditas", icon: Plus },
                { href: "/admin/markets", label: "Pasar", icon: Plus },
                { href: "/admin/users", label: "Pengguna", icon: ShieldAlert },
              ].map((item) => (
                <Link key={item.href} href={item.href} className="flex items-center gap-2 bg-surface px-4 py-3 text-[11.5px] font-medium hover:bg-primary/[0.02]">
                  <item.icon className="h-3 w-3 text-muted" /> {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="border border-line bg-lime-soft/40 p-5">
            <p className="label-xs text-accent">Pipeline</p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
              {stats.activeSources} sumber aktif · {formatNumber(stats.observation_count)} observasi.
              Sinkronisasi eksternal belum diaktifkan pada versi ini; data masuk melalui seed, impor
              CSV, dan moderasi komunitas.
            </p>
            <Link href="/admin/pipeline" className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:underline">
              Lihat monitoring <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </aside>
      </div>

      <section className="mt-8">
        <div className="flex items-end justify-between border-b border-line pb-3">
          <div>
            <p className="label-xs text-accent">Audit</p>
            <h2 className="mt-1 text-[16px] font-semibold tracking-tight">Aktivitas sistem terbaru</h2>
          </div>
          <span className="text-[11px] uppercase tracking-[0.1em] text-muted">8 entri terakhir</span>
        </div>
        <div className="mt-3 divide-y divide-line border border-line bg-surface">
          {audit.map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-[11.5px]">
              <div className="flex items-center gap-3">
                <span className="h-1 w-1 rounded-full bg-primary" />
                <span className="font-medium">{actionLabels[entry.action] ?? entry.action}</span>
                <span className="text-muted">{entry.actor_name ?? "sistem"}</span>
                {entry.entity_type && <span className="text-[11px] uppercase tracking-[0.08em] text-muted">{entry.entity_type}</span>}
              </div>
              <span className="text-[11px] text-muted" title={formatDateTime(entry.created_at)}>
                {relativeDate(entry.created_at)}
              </span>
            </div>
          ))}
          {audit.length === 0 && <p className="px-5 py-6 text-[11px] text-muted">Belum ada aktivitas.</p>}
        </div>
      </section>
    </>
  );
}
