import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BellRing,
  Bookmark,
  BookmarkX,
  ClipboardList,
  MessageSquareText,
  Shield,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Change } from "@/components/ui/change";
import { Freshness } from "@/components/ui/freshness";
import { EmptyState, TextLink } from "@/components/ui/section";
import { CommodityMark } from "@/components/commodity-mark";
import { requireUser } from "@/lib/auth";
import { toggleWatchlistAction, markNotificationsReadAction } from "@/lib/actions/user";
import { logoutAction } from "@/lib/actions/auth";
import {
  getMySubmissions,
  getNotifications,
  getPriceAlerts,
  getSubmissionStats,
  getWatchlistDetailed,
} from "@/lib/queries";
import { formatDate, formatIDR, relativeDate, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard" };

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

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  const watchlist = getWatchlistDetailed(user.id);
  const notifications = getNotifications(user.id);
  const submissions = getMySubmissions(user.id);
  const submissionStats = getSubmissionStats();
  const alerts = getPriceAlerts(user.id);
  const activeAlerts = alerts.filter((alert) => alert.is_active).length;
  const unread = notifications.filter((notification) => !notification.is_read).length;
  const initials = user.full_name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const pendingMine = submissions.filter((item) => ["pending", "under_review", "flagged"].includes(item.status)).length;
  const approvedMine = submissions.filter((item) => item.status === "approved").length;

  return (
    <>
      <PageHeader
        eyebrow="Ruang kerja"
        title={`Selamat datang, ${user.full_name.split(" ")[0]}.`}
        description="Pantau komoditas pilihan Anda, tinjau status laporan, dan lanjutkan analisis dari titik terakhir."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-3 w-3" /> Role: {user.role}
            </span>
            <span className="text-line-strong">·</span>
            <span>Bergabung {formatDate(user.created_at)}</span>
            <span className="text-line-strong">·</span>
            <span>{formatNumber(watchlist.length)} item dipantau</span>
          </>
        }
        aside={
          <div className="flex flex-wrap gap-2">
            <Link href="/community" className="inline-flex h-10 items-center gap-1.5 bg-primary px-4 text-[12px] font-medium text-ivory hover:bg-band">
              Lapor harga <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/assistant" className="inline-flex h-10 items-center gap-1.5 border border-line-strong px-4 text-[12px] font-medium hover:border-primary">
              <MessageSquareText className="h-3.5 w-3.5" /> Tanya asisten
            </Link>
          </div>
        }
      />

      <div className="container-page py-8">
        {params.welcome && (
          <div className="mb-6 border border-primary/20 bg-lime-soft px-4 py-3 text-[12px] text-accent">
            Akun Anda berhasil dibuat. Tambahkan komoditas ke watchlist atau kirim laporan harga pertama.
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-2 border-y border-line lg:grid-cols-4">
          {[
            { label: "Watchlist", value: watchlist.length, sub: "komoditas–pasar", icon: Bookmark },
            { label: "Notifikasi baru", value: unread, sub: `${notifications.length} total`, icon: Bell },
            { label: "Laporan menunggu", value: pendingMine, sub: "dalam moderasi", icon: ClipboardList },
            { label: "Laporan disetujui", value: approvedMine, sub: "masuk dataset publik", icon: Sparkles },
          ].map((item, index) => (
            <div
              key={item.label}
              className={`py-5 ${index % 2 === 1 ? "border-l border-line pl-5" : "pr-5"} ${index < 2 ? "border-b border-line lg:border-b-0" : ""} ${index > 0 ? "lg:border-l lg:border-line lg:pl-6" : "lg:pr-6"}`}
            >
              <div className="flex items-center justify-between">
                <p className="label-xs">{item.label}</p>
                <item.icon className="h-3.5 w-3.5 text-muted" />
              </div>
              <p className="tnum mt-3 text-[30px] font-semibold leading-none tracking-[-0.04em]">{item.value}</p>
              <p className="mt-1.5 text-[11px] uppercase tracking-[0.08em] text-muted">{item.sub}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Watchlist */}
          <section className="lg:col-span-8">
            <div className="flex items-end justify-between border-b border-line pb-3">
              <div>
                <p className="label-xs text-accent">Watchlist</p>
                <h2 className="mt-1 text-[19px] font-semibold tracking-tight">Pasar yang Anda pantau</h2>
              </div>
              <TextLink href="/prices" className="text-[11px]">Tambah komoditas</TextLink>
            </div>

            {watchlist.length === 0 ? (
              <div className="mt-4 border border-line bg-surface">
                <EmptyState
                  title="Watchlist masih kosong"
                  description="Buka halaman komoditas dan tekan ikon panah pada pasar yang ingin Anda pantau. Ringkasan perubahan akan muncul di sini."
                  action={
                    <Link href="/prices" className="inline-flex h-10 items-center bg-primary px-4 text-[12px] font-medium text-ivory">
                      Jelajahi harga
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="mt-4 border border-line bg-surface">
                {watchlist.map((item) => (
                  <div key={item.id} className="border-b border-line px-5 py-3.5 last:border-b-0">
                    <div className="flex items-start justify-between gap-4">
                      <Link href={`/prices/${item.commodity_slug}`} className="group flex min-w-0 items-center gap-3">
                        <CommodityMark category={item.category_slug ?? "sayuran"} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium group-hover:text-accent">{item.commodity_name}</p>
                          <p className="truncate text-[11px] uppercase tracking-[0.08em] text-muted">
                            {item.market_name} · {item.region_name}
                          </p>
                        </div>
                      </Link>
                      <form action={toggleWatchlistAction}>
                        <input type="hidden" name="commodity_id" value={item.commodity_id} />
                        <input type="hidden" name="market_id" value={item.market_id} />
                        <input type="hidden" name="redirect_to" value="/dashboard" />
                        <input type="hidden" name="watched" value="0" />
                        <button
                          type="submit"
                          title="Hapus dari watchlist"
                          className="relative grid h-7 w-7 place-items-center border border-line text-muted transition-colors after:absolute after:-inset-2 hover:border-danger hover:text-danger"
                        >
                          <BookmarkX className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <Freshness date={item.observation_date} />
                        <span className="max-w-[180px] truncate text-[11px] text-muted" title={item.source_name ?? ""}>
                          {item.source_name ?? "Belum ada observasi"}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <p className="tnum text-[13px] font-semibold">{formatIDR(item.latest_price)}</p>
                          <p className="text-[11px] uppercase tracking-[0.08em] text-muted">per {item.unit_symbol}</p>
                        </div>
                        <div className="w-[64px]">
                          <Change value={item.change_pct} className="justify-end text-[11.5px]" />
                          <p className="mt-0.5 text-[11px] text-muted">7 hari</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Submissions */}
            <div className="mt-10 flex items-end justify-between border-b border-line pb-3">
              <div>
                <p className="label-xs text-accent">Kontribusi</p>
                <h2 className="mt-1 text-[19px] font-semibold tracking-tight">Laporan harga saya</h2>
              </div>
              <TextLink href="/community" className="text-[11px]">Kirim laporan</TextLink>
            </div>
            <div className="mt-4 overflow-x-auto border border-line bg-surface">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-canvas/50">
                    {["Komoditas", "Pasar", "Harga", "Tanggal", "Status"].map((header) => (
                      <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((submission) => (
                    <tr key={submission.id} className="border-b border-line/70 last:border-b-0">
                      <td className="px-4 py-3 pl-5 text-[11.5px] font-medium">{submission.commodity_name}</td>
                      <td className="px-4 py-3 text-[11px] text-muted">{submission.market_name}</td>
                      <td className="tnum px-4 py-3 text-[11.5px]">
                        {formatIDR(submission.price)}/{submission.unit_symbol}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-muted">{formatDate(submission.observation_date)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone[submission.status] ?? "slate"}>
                          {statusLabel[submission.status] ?? submission.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {submissions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-[11.5px] text-muted">
                        Belum ada laporan. Kontribusi pertama Anda membantu kelengkapan data pasar.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Laporan yang belum disetujui tidak masuk ke dataset publik. Status total platform:{" "}
              {submissionStats.pending} menunggu, {submissionStats.approved} disetujui, {submissionStats.rejected} ditolak.
            </p>
          </section>

          {/* Sidebar */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="border border-line bg-surface p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BellRing className="h-3.5 w-3.5 text-accent" />
                  <p className="text-[11.5px] font-semibold">Peringatan harga</p>
                </div>
                <span className="tnum text-[13px] font-semibold">{activeAlerts}</span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                {alerts.length > 0
                  ? `${activeAlerts} aktif dari ${alerts.length} peringatan.`
                  : "Belum ada peringatan. Pantau ambang harga tertentu dan terima notifikasi."}
              </p>
              <div className="mt-3 flex gap-2">
                <Link href="/alerts" className="inline-flex h-8 flex-1 items-center justify-center border border-line-strong text-[11.5px] font-medium hover:border-primary">
                  Kelola
                </Link>
                <Link href="/alerts" className="inline-flex h-8 flex-1 items-center justify-center bg-primary text-[11.5px] font-medium text-ivory hover:bg-band">
                  Buat baru
                </Link>
              </div>
            </div>

            <div className="border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Bell className="h-3.5 w-3.5 text-accent" />
                  <p className="text-[12px] font-semibold">Notifikasi</p>
                </div>
                {unread > 0 && (
                  <form action={markNotificationsReadAction}>
                    <button type="submit" className="text-[11px] uppercase tracking-[0.08em] text-accent hover:underline">
                      Tandai dibaca
                    </button>
                  </form>
                )}
              </div>
              <div className="divide-y divide-line">
                {notifications.slice(0, 5).map((notification) => (
                  <div key={notification.id} className="px-5 py-3">
                    <div className="flex items-start gap-2">
                      <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${notification.is_read ? "bg-line-strong" : "bg-primary"}`} />
                      <div>
                        <p className={`text-[11px] leading-snug ${notification.is_read ? "text-muted" : "font-medium text-fg"}`}>
                          {notification.title}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{notification.message}</p>
                        <p className="mt-1 text-[11px] uppercase tracking-[0.08em] text-muted">{relativeDate(notification.created_at)}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="px-5 py-6 text-[11px] text-muted">Belum ada notifikasi.</p>
                )}
              </div>
              <div className="border-t border-line px-5 py-3 text-[11px] leading-relaxed text-muted">
                Kanal in-app aktif. Email dan push notification direncanakan pada fase berikutnya.
              </div>
            </div>

            <div className="border border-line bg-surface p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-[13px] font-semibold text-ivory">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{user.full_name}</p>
                  <p className="truncate text-[11.5px] text-muted">{user.email}</p>
                  <Link href="/profile" className="mt-0.5 inline-block text-[11px] font-medium text-accent hover:underline">
                    Kelola profil
                  </Link>
                  <Link href="/settings" className="ml-2 inline-block text-[11px] font-medium text-accent hover:underline">
                    Pengaturan
                  </Link>
                </div>
              </div>
              <div className="mt-4 space-y-2 border-t border-line pt-3 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-muted">Role</span>
                  <span className="font-medium capitalize">{user.role}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Terdaftar</span>
                  <span>{formatDate(user.created_at)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Laporan valid</span>
                  <span className="tnum">{approvedMine}</span>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                {user.role === "admin" && (
                  <Link href="/admin" className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 border border-primary bg-primary text-[11px] font-medium text-ivory hover:bg-band">
                    Admin <ArrowUpRight className="h-3 w-3" />
                  </Link>
                )}
                <form action={logoutAction} className="flex-1">
                  <button type="submit" className="h-9 w-full border border-line-strong text-[11px] font-medium text-muted transition-colors hover:border-danger hover:text-danger">
                    Keluar
                  </button>
                </form>
              </div>
            </div>

            <div className="border border-line bg-lime-soft/50 p-5">
              <p className="label-xs text-accent">Tips</p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Satu komoditas dapat dipantau di beberapa pasar sekaligus. Bandingkan pergerakan untuk
                melihat apakah kenaikan bersifat lokal atau menyeluruh.
              </p>
              <Link href="/compare" className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:underline">
                Buka perbandingan <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
