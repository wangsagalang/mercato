import Link from "next/link";
import { ArrowUpRight, CheckCircle2, ShieldCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { DemoNotice } from "@/components/demo-notice";
import { CommunityForm } from "@/components/community/community-form";
import { getCurrentUser } from "@/lib/auth";
import { readOnlyMode } from "@/lib/config";
import {
  getContributorStats,
  getCommodities,
  getMarkets,
  getMySubmissions,
  getSubmissionStats,
  getSubmissions,
  contributorTier,
} from "@/lib/queries";
import { formatDate, formatIDR, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Kontribusi Harga",
  description: "Laporkan harga pasar yang Anda amati dan bantu melengkapi data lokal.",
};

const statusTone: Record<string, "forest" | "clay" | "slate" | "lime"> = {
  approved: "forest",
  pending: "slate",
  under_review: "lime",
  flagged: "clay",
  rejected: "clay",
};

const statusLabel: Record<string, string> = {
  approved: "Disetujui",
  pending: "Menunggu",
  under_review: "Ditinjau",
  flagged: "Ditandai",
  rejected: "Ditolak",
};

const workflow = [
  { title: "Kelengkapan data", copy: "Komoditas, pasar, harga, satuan, dan tanggal wajib terisi." },
  { title: "Validasi awal", copy: "Harga positif, tanggal wajar, satuan sesuai, dan tidak ada input berulang." },
  { title: "Deteksi duplikasi", copy: "Kombinasi pengguna, komoditas, pasar, dan tanggal diperiksa." },
  { title: "Moderasi manusia", copy: "Moderator meninjau bukti dan konteks sebelum menyetujui." },
  { title: "Publikasi", copy: "Laporan disetujui masuk dataset dengan sumber kontribusi komunitas." },
];

export default async function CommunityPage() {
  const user = await getCurrentUser();
  const commodities = getCommodities().map((item) => ({
    id: item.id,
    name: item.name,
    unit_symbol: item.unit_symbol,
  }));
  const markets = getMarkets().map((item) => ({
    id: item.id,
    name: item.name,
    region_name: item.region_name,
  }));
  const stats = getSubmissionStats();
  const approvedRecent = getSubmissions("approved").slice(0, 6);
  const mine = user ? getMySubmissions(user.id) : [];
  const mineStats = {
    pending: mine.filter((item) => ["pending", "under_review", "flagged"].includes(item.status)).length,
    approved: mine.filter((item) => item.status === "approved").length,
  };

  const contributors = getContributorStats()
    .filter((item) => item.approved > 0)
    .slice(0, 4);

  return (
    <>
      <PageHeader
        eyebrow="Pelaporan komunitas"
        title="Data pasar juga datang dari lapangan."
        description="Kontribusi Anda membantu memperluas cakupan harga pasar. Setiap laporan melewati validasi, deteksi duplikasi, dan moderasi manusia sebelum dipublikasikan."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5"><Users className="h-3 w-3" /> {formatNumber(stats.total)} laporan diterima</span>
            <span className="text-line-strong">·</span>
            <span>{formatNumber(stats.approved)} disetujui</span>
            <span className="text-line-strong">·</span>
            <span>{formatNumber(stats.pending)} menunggu moderasi</span>
          </>
        }
        aside={<DemoNotice compact className="max-w-sm" />}
      />

      <div className="container-page py-8">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 rounded-2xl border border-line bg-surface px-4 py-3 font-mono text-[11px] uppercase tracking-[0.04em] text-muted">
          <span className="text-accent">Ledger komunitas</span>
          <span>
            <strong className="font-medium text-fg">{formatNumber(stats.total)}</strong> laporan
          </span>
          <span className="text-line-strong">·</span>
          <span>
            <strong className="font-medium text-fg">{formatNumber(stats.approved)}</strong> disetujui
          </span>
          <span className="text-line-strong">·</span>
          <span>
            <strong className="font-medium text-fg">{formatNumber(stats.pending)}</strong> menunggu
          </span>
          <span className="text-line-strong">·</span>
          <span>
            <strong className="font-medium text-fg">{formatNumber(stats.rejected)}</strong> ditolak
          </span>
          <span className="ml-auto normal-case tracking-normal">Sejak dataset dimulai</span>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <CommunityForm
              commodities={commodities}
              markets={markets}
              loggedIn={Boolean(user)}
              readOnly={readOnlyMode()}
            />

            {user && (
              <section>
                <div className="flex items-end justify-between border-b border-line pb-3">
                  <div>
                    <p className="label-xs text-accent">Riwayat Anda</p>
                    <h2 className="mt-1 text-[19px] font-semibold tracking-tight">Laporan saya</h2>
                  </div>
                  <div className="flex gap-2 text-[11px] uppercase tracking-[0.08em] text-muted">
                    <span>{mineStats.pending} menunggu</span>
                    <span>·</span>
                    <span>{mineStats.approved} disetujui</span>
                  </div>
                </div>
                <div className="mt-4 overflow-x-auto border border-line bg-surface">
                  <table className="w-full min-w-[760px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-line bg-canvas/50">
                        {["Komoditas", "Pasar", "Harga", "Tanggal", "Status", "Catatan moderator"].map((header) => (
                          <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {mine.map((submission) => (
                        <tr key={submission.id} className="border-b border-line/70 align-top last:border-b-0">
                          <td className="px-4 py-3 pl-5 text-[11.5px] font-medium">{submission.commodity_name}</td>
                          <td className="px-4 py-3 text-[11px] text-muted">
                            {submission.market_name}
                            <span className="block text-[11px] uppercase tracking-[0.06em]">{submission.region_name}</span>
                          </td>
                          <td className="tnum px-4 py-3 text-[11.5px]">
                            {formatIDR(submission.price)}/{submission.unit_symbol}
                          </td>
                          <td className="px-4 py-3 text-[11px] text-muted">{formatDate(submission.observation_date)}</td>
                          <td className="px-4 py-3">
                            <Badge tone={statusTone[submission.status] ?? "slate"}>
                              {statusLabel[submission.status] ?? submission.status}
                            </Badge>
                          </td>
                          <td className="max-w-[220px] px-4 py-3 text-[11px] leading-relaxed text-muted">
                            {submission.rejection_reason ?? (submission.notes ? submission.notes : "—")}
                          </td>
                        </tr>
                      ))}
                      {mine.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-[11.5px] text-muted">
                            Belum ada laporan. Gunakan formulir di atas untuk mulai berkontribusi.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section>
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
                <div>
                  <p className="label-xs text-accent">Kontribusi terverifikasi</p>
                  <h2 className="mt-1 text-[19px] font-semibold tracking-tight">Laporan komunitas terbaru</h2>
                </div>
                <Badge tone="forest">Sumber: komunitas</Badge>
              </div>
              <div className="ios-card mt-4 divide-y divide-line">
                {approvedRecent.map((submission) => (
                  <div
                    key={submission.id}
                    className="flex flex-wrap items-baseline justify-between gap-3 px-5 py-3"
                  >
                    <div>
                      <p className="text-[12px] font-medium">{submission.commodity_name}</p>
                      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
                        {submission.market_name} · {submission.region_name}
                      </p>
                    </div>
                    <div className="flex items-baseline gap-4">
                      <span className="tnum text-[13px] font-semibold">
                        {formatIDR(submission.price)}
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
                        {formatDate(submission.observation_date)}
                      </span>
                    </div>
                  </div>
                ))}
                {approvedRecent.length === 0 && (
                  <p className="py-5 text-[11.5px] text-muted">
                    Belum ada laporan komunitas yang disetujui.
                  </p>
                )}
              </div>
            </section>
          </div>

          <aside className="min-w-0 space-y-8 lg:col-span-4">
            <div className="ios-card p-4">
              <div className="border-b border-line pb-3">
                <p className="label-xs">Alur moderasi</p>
                <h2 className="mt-1 text-[15px] font-semibold tracking-tight">Dari laporan ke dataset</h2>
              </div>
              <div>
                {workflow.map((step, index) => (
                  <div key={step.title} className="flex gap-3 border-b border-line py-3 last:border-b-0">
                    <span className="tnum mt-0.5 text-[11px] text-accent">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <p className="text-[11.5px] font-medium">{step.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{step.copy}</p>
                    </div>
                    {index === workflow.length - 1 && <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-accent" />}
                  </div>
                ))}
              </div>
            </div>

            <div className="ios-card p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                <p className="text-[11.5px] font-semibold">Kontrol penyalahgunaan</p>
              </div>
              <ul className="mt-3 space-y-2 text-[11.5px] leading-relaxed text-muted">
                <li>· Rate limiting pengiriman laporan.</li>
                <li>· Deteksi duplikasi berbasis kombinasi data.</li>
                <li>· Validasi rentang &amp; kewajaran harga.</li>
                <li>· Antrean moderasi manusia.</li>
                <li>· Audit log untuk tindakan penting.</li>
              </ul>
              <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
                Reputasi kontributor dapat membantu peninjauan, tetapi tidak pernah menjadi satu-satunya
                dasar penerimaan data.
              </p>
            </div>

            <div className="ios-card p-4">
              <div className="flex items-center justify-between pb-2">
                <p className="text-[11.5px] font-semibold">Kontributor teratas</p>
                <Users className="h-3.5 w-3.5 text-muted" />
              </div>
              <div className="divide-y divide-line">
                {contributors.map((contributor, index) => (
                  <div key={contributor.user_id} className="flex items-center gap-3 py-3">
                    <span className="tnum w-3 text-[11px] text-muted">{index + 1}</span>
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-primary-soft text-[11px] font-semibold text-accent">
                      {contributor.name
                        .split(" ")
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium">{contributor.name}</p>
                      <p className="text-[11px] uppercase tracking-[0.08em] text-muted">
                        {contributorTier(contributor.approved) === "terverifikasi"
                          ? "Terverifikasi"
                          : contributorTier(contributor.approved) === "aktif"
                            ? "Aktif"
                            : "Baru"}{" "}
                        · {contributor.last_activity ? `terakhir ${formatDate(contributor.last_activity)}` : ""}
                      </p>
                    </div>
                    <span className="tnum text-[11px] font-semibold">{contributor.approved}</span>
                  </div>
                ))}
                {contributors.length === 0 && (
                  <p className="px-5 py-5 text-[11px] text-muted">Belum ada kontributor terverifikasi.</p>
                )}
              </div>
            </div>

            <div className="ios-card p-4">
              <p className="label-xs text-accent">Standar kontribusi</p>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Amati harga yang benar-benar Anda lihat. Jangan mengirim perkiraan, harga dari media
                sosial, atau data lama tanpa tanggal jelas. Bukti membantu moderator.
              </p>
              <Link href="/prices" className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:underline">
                Cek harga yang sudah ada <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
