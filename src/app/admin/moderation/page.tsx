import Link from "next/link";
import { ArrowUpRight, Check, ExternalLink, ShieldCheck, X } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { requireModerator } from "@/lib/auth";
import { moderateSubmissionAction } from "@/lib/actions/admin";
import { getSubmissions, getSubmissionStats } from "@/lib/queries";
import { formatDate, formatIDR, formatNumber, relativeDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SubmissionRow } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Moderasi" };

const tabs = [
  { key: "queue", label: "Antrean" },
  { key: "approved", label: "Disetujui" },
  { key: "rejected", label: "Ditolak" },
  { key: "all", label: "Semua" },
];

const statusTone: Record<string, "forest" | "clay" | "slate" | "lime"> = {
  approved: "forest",
  rejected: "clay",
  pending: "slate",
  under_review: "lime",
  flagged: "clay",
};

function filterRows(rows: SubmissionRow[], tab: string) {
  if (tab === "queue") return rows.filter((row) => ["pending", "under_review", "flagged"].includes(row.status));
  if (tab === "approved") return rows.filter((row) => row.status === "approved");
  if (tab === "rejected") return rows.filter((row) => row.status === "rejected");
  return rows;
}

export default async function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireModerator();
  const params = await searchParams;
  const tab = typeof params.status === "string" && ["queue", "approved", "rejected", "all"].includes(params.status) ? params.status : "queue";
  const allRows = getSubmissions();
  const rows = filterRows(allRows, tab);
  const stats = getSubmissionStats();
  const queue = allRows.filter((row) => ["pending", "under_review", "flagged"].includes(row.status));
  const approvalRate = stats.approved + stats.rejected > 0 ? (stats.approved / (stats.approved + stats.rejected)) * 100 : 0;

  return (
    <>
      <AdminHeader
        eyebrow="Community moderation"
        title="Pusat moderasi"
        description="Tinjau laporan harga komunitas. Hanya laporan yang disetujui masuk ke dataset publik; setiap keputusan tercatat."
      />

      {(params.ok || params.error) && (
        <div
          className={cn(
            "mb-5 border px-4 py-3 text-[11.5px]",
            params.ok ? "border-primary/25 bg-lime-soft text-accent" : "border-danger/30 bg-danger-soft text-danger",
          )}
        >
          {params.ok === "approved" && "Laporan disetujui dan dipublikasikan sebagai observasi komunitas."}
          {params.ok === "rejected" && "Laporan ditolak. Kontributor menerima notifikasi alasan penolakan."}
          {typeof params.error === "string" && decodeURIComponent(params.error)}
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 border border-line bg-surface md:grid-cols-4">
        {[
          { label: "Antrean", value: stats.pending, sub: "termasuk flagged" },
          { label: "Disetujui", value: stats.approved, sub: `${approvalRate.toFixed(0)}% dari keputusan` },
          { label: "Ditolak", value: stats.rejected, sub: "tidak dipublikasikan" },
          { label: "Total laporan", value: stats.total, sub: "sejak awal" },
        ].map((item, index) => (
          <div key={item.label} className={cn("px-4 py-3.5", index > 0 && "border-l border-line")}>
            <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{item.label}</p>
            <p className="tnum mt-1.5 text-[20px] font-semibold leading-none">{formatNumber(item.value)}</p>
            <p className="mt-1 text-[11px] text-muted">{item.sub}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-1">
          {tabs.map((item) => (
            <Link
              key={item.key}
              href={`/admin/moderation?status=${item.key}`}
              className={cn(
                "px-3 py-1.5 text-[11px] font-medium transition-colors",
                tab === item.key ? "bg-primary text-ivory" : "text-muted hover:bg-primary/5",
              )}
            >
              {item.label}
              {item.key === "queue" && stats.pending > 0 && (
                <span className="tnum ml-1.5 bg-lime px-1 text-[11px] font-semibold text-ink">{stats.pending}</span>
              )}
            </Link>
          ))}
        </div>
        <p className="text-[11px] text-muted">{rows.length} laporan ditampilkan</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-3 lg:col-span-8">
          {rows.map((submission) => {
            const canModerate = ["pending", "under_review", "flagged"].includes(submission.status);
            return (
              <div key={submission.id} className="border border-line bg-surface">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[13.5px] font-semibold">{submission.commodity_name}</h2>
                      <Badge tone={statusTone[submission.status] ?? "slate"}>{submission.status}</Badge>
                      {submission.notes?.toLowerCase().includes("menyimpang") && (
                        <Badge tone="clay">harga menyimpang</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      {submission.market_name} · {submission.region_name} · oleh {submission.user_name} (
                      {submission.user_email})
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tnum text-[15px] font-semibold">{formatIDR(submission.price)}</p>
                    <p className="text-[11px] uppercase tracking-[0.08em] text-muted">per {submission.unit_symbol}</p>
                  </div>
                </div>

                <div className="grid gap-4 px-5 py-4 sm:grid-cols-[1fr_auto]">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px]">
                      <span className="text-muted">Tanggal amati: <span className="font-medium text-fg">{formatDate(submission.observation_date)}</span></span>
                      <span className="text-muted">Dikirim: <span className="font-medium text-fg">{relativeDate(submission.created_at)}</span></span>
                      {submission.reviewed_at && (
                        <span className="text-muted">Ditinjau: <span className="font-medium text-fg">{formatDate(submission.reviewed_at)}</span> oleh {submission.reviewer_name}</span>
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Catatan kontributor</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted">{submission.notes ?? "—"}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {submission.evidence_url ? (
                        <a
                          href={submission.evidence_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 border border-line px-2 py-1 text-[11px] font-medium text-accent hover:border-primary"
                        >
                          Lihat bukti <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-muted">Tanpa bukti lampiran</span>
                      )}
                      <Link href={`/prices/${submission.commodity_slug}`} className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-accent">
                        Bandingkan harga publik <ArrowUpRight className="h-2.5 w-2.5" />
                      </Link>
                    </div>
                    {submission.rejection_reason && (
                      <div className="border border-danger/20 bg-danger-soft/50 px-3 py-2 text-[11.5px] leading-relaxed text-danger">
                        Alasan penolakan: {submission.rejection_reason}
                      </div>
                    )}
                  </div>

                  {canModerate && (
                    <div className="flex flex-col gap-2 sm:w-[180px]">
                      <form action={moderateSubmissionAction}>
                        <input type="hidden" name="id" value={submission.id} />
                        <input type="hidden" name="decision" value="approve" />
                        <button
                          type="submit"
                          className="inline-flex h-8 w-full items-center justify-center gap-1.5 bg-primary text-[11.5px] font-medium text-ivory hover:bg-band"
                        >
                          <Check className="h-3 w-3" /> Setujui &amp; publikasikan
                        </button>
                      </form>
                      <details className="border border-line">
                        <summary className="flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-[11.5px] font-medium text-danger">
                          <X className="h-3 w-3" /> Tolak laporan
                        </summary>
                        <form action={moderateSubmissionAction} className="space-y-2 border-t border-line p-2.5">
                          <input type="hidden" name="id" value={submission.id} />
                          <input type="hidden" name="decision" value="reject" />
                          <textarea
                            name="reason"
                            rows={2}
                            required
                            minLength={5}
                            placeholder="Alasan penolakan (min. 5 karakter)"
                            className="field resize-y text-[11px]"
                          />
                          <button type="submit" className="h-7 w-full bg-danger-fill text-[11px] font-medium text-white hover:bg-[#8a1717]">
                            Kirim penolakan
                          </button>
                        </form>
                      </details>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {rows.length === 0 && (
            <div className="border border-line bg-surface px-6 py-16 text-center">
              <ShieldCheck className="mx-auto h-6 w-6 text-accent" strokeWidth={1.4} />
              <p className="mt-4 text-[13px] font-semibold">
                {tab === "queue" ? "Antrean moderasi bersih" : "Tidak ada laporan pada kategori ini"}
              </p>
              <p className="mx-auto mt-1.5 max-w-sm text-[11px] leading-relaxed text-muted">
                {tab === "queue"
                  ? "Laporan baru akan muncul di sini setelah melewati validasi awal."
                  : "Keputusan moderasi akan tercatat beserta alasan dan peninjau."}
              </p>
            </div>
          )}
        </div>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <p className="label-xs">Panduan</p>
              <h2 className="mt-1 text-[13.5px] font-semibold">Kriteria peninjauan</h2>
            </div>
            <ul className="space-y-3 p-5 text-[11.5px] leading-relaxed text-muted">
              <li>
                <span className="font-medium text-fg">1. Kewajaran harga.</span> Bandingkan dengan
                observasi pasar lain pada tanggal berdekatan. Deviasi &gt;35% perlu bukti kuat.
              </li>
              <li>
                <span className="font-medium text-fg">2. Konsistensi lokasi.</span> Pastikan pasar dan
                wilayah sesuai dengan laporan.
              </li>
              <li>
                <span className="font-medium text-fg">3. Bukti.</span> Foto atau tautan yang
                mendukung lebih kuat daripada catatan tanpa bukti.
              </li>
              <li>
                <span className="font-medium text-fg">4. Duplikasi.</span> Jangan menyetujui laporan
                ganda untuk kombinasi yang sama.
              </li>
              <li>
                <span className="font-medium text-fg">5. Reputasi bukan segalanya.</span> Kontributor
                baru tetap dapat disetujui bila data valid.
              </li>
            </ul>
          </div>

          <div className="border border-line bg-surface p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Dampak keputusan</p>
            <div className="mt-3 space-y-2.5 text-[11.5px] leading-relaxed text-muted">
              <p className="flex items-start gap-2"><Check className="mt-0.5 h-3 w-3 shrink-0 text-accent" /> Observasi baru masuk dataset dengan sumber komunitas.</p>
              <p className="flex items-start gap-2"><Check className="mt-0.5 h-3 w-3 shrink-0 text-accent" /> Kontributor menerima notifikasi in-app.</p>
              <p className="flex items-start gap-2"><Check className="mt-0.5 h-3 w-3 shrink-0 text-accent" /> Tindakan tercatat pada audit log.</p>
              <p className="flex items-start gap-2"><X className="mt-0.5 h-3 w-3 shrink-0 text-danger" /> Data yang ditolak tidak pernah tampil publik.</p>
            </div>
            <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
              {queue.length} laporan menunggu keputusan saat ini.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
