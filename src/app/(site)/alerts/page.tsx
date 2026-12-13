import Link from "next/link";
import { ArrowUpRight, BellRing, Pause, Play, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState, TextLink } from "@/components/ui/section";
import { AlertForm } from "@/components/alerts/alert-form";
import { CommodityMark } from "@/components/commodity-mark";
import { requireUser } from "@/lib/auth";
import { togglePriceAlertAction, deletePriceAlertAction } from "@/lib/actions/alerts";
import { getCommodities, getMarkets, getNotifications, getPriceAlerts } from "@/lib/queries";
import { formatDate, formatIDR, formatNumber, formatPct, relativeDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Peringatan Harga" };

const conditionLabels: Record<string, string> = {
  above: "Harga ≥",
  below: "Harga ≤",
  change_pct: "Perubahan 7 hari ≥",
};

export default async function AlertsPage() {
  const user = await requireUser("/alerts");
  const alerts = getPriceAlerts(user.id);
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
  const notifications = getNotifications(user.id).filter((item) => item.notification_type === "alert");
  const active = alerts.filter((alert) => alert.is_active);
  const triggered = alerts.filter((alert) => alert.last_triggered_at);

  return (
    <>
      <PageHeader
        eyebrow="Watchlist & alerts"
        breadcrumb={[
          { href: "/dashboard", label: "Dashboard" },
          { href: "/alerts", label: "Peringatan" },
        ]}
        title="Peringatan harga."
        description="Pantau ambang harga tertentu dan terima notifikasi in-app ketika kondisi terpenuhi. Peringatan dievaluasi setiap ada data baru atau perubahan harga."
        meta={
          <>
            <span>{formatNumber(active.length)} aktif</span>
            <span className="text-line-strong">·</span>
            <span>{formatNumber(triggered.length)} pernah terpicu</span>
            <span className="text-line-strong">·</span>
            <span>Maksimal 20 peringatan per akun</span>
          </>
        }
        aside={
          <Link href="/prices" className="inline-flex h-10 items-center gap-1.5 border border-line-strong px-4 text-[12px] font-medium hover:border-primary">
            Tambah dari katalog <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="container-page grid gap-8 py-8 lg:grid-cols-12">
        <section className="lg:col-span-8">
          <div className="flex items-end justify-between border-b border-line pb-3">
            <div>
              <p className="label-xs text-accent">Daftar peringatan</p>
              <h2 className="mt-1 text-[19px] font-semibold tracking-tight">Ambang yang Anda pantau</h2>
            </div>
            <Badge tone="outline">{alerts.length} peringatan</Badge>
          </div>

          {alerts.length === 0 ? (
            <div className="mt-4 border border-line bg-surface">
              <EmptyState
                title="Belum ada peringatan harga"
                description="Buat peringatan untuk satu pasar atau semua pasar. Anda akan menerima notifikasi in-app saat harga melewati ambang yang ditentukan."
              />
            </div>
          ) : (
            <div className="mt-4 border border-line bg-surface">
              {alerts.map((alert) => {
                const conditionMet =
                  alert.latest_price !== null &&
                  alert.condition_type === "above" &&
                  alert.latest_price >= alert.threshold_value;
                return (
                  <div key={alert.id} className="border-b border-line px-5 py-4 last:border-b-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Link href={`/prices/${alert.commodity_slug}`} className="flex min-w-0 items-center gap-3">
                        <CommodityMark category={alert.category_slug} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium">{alert.commodity_name}</p>
                          <p className="truncate text-[11px] uppercase tracking-[0.08em] text-muted">
                            {alert.market_name ?? "Semua pasar"} {alert.region_name ? `· ${alert.region_name}` : ""}
                          </p>
                        </div>
                      </Link>
                      <div className="flex items-center gap-2">
                        <Badge tone={alert.is_active ? "forest" : "slate"}>
                          {alert.is_active ? "Aktif" : "Dijeda"}
                        </Badge>
                        <form action={togglePriceAlertAction}>
                          <input type="hidden" name="id" value={alert.id} />
                          <input type="hidden" name="active" value={alert.is_active ? "0" : "1"} />
                          <button
                            type="submit"
                            title={alert.is_active ? "Jeda peringatan" : "Aktifkan peringatan"}
                            className="relative grid h-7 w-7 place-items-center border border-line text-muted after:absolute after:-inset-2 hover:border-primary hover:text-accent"
                          >
                            {alert.is_active ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                          </button>
                        </form>
                        <form action={deletePriceAlertAction}>
                          <input type="hidden" name="id" value={alert.id} />
                          <button
                            type="submit"
                            title="Hapus peringatan"
                            className="relative grid h-7 w-7 place-items-center border border-line text-muted after:absolute after:-inset-2 hover:border-danger hover:text-danger"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </form>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Kondisi</p>
                        <p className="mt-1 text-[11px] font-medium">
                          {conditionLabels[alert.condition_type] ?? alert.condition_type}{" "}
                          {alert.condition_type === "change_pct"
                            ? `${alert.threshold_value}%`
                            : `${formatIDR(alert.threshold_value)}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Harga terbaru</p>
                        <p className="tnum mt-1 text-[11px] font-medium">{formatIDR(alert.latest_price)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Observasi</p>
                        <p className="mt-1 text-[11px] text-muted">{formatDate(alert.latest_date)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Terakhir terpicu</p>
                        <p className="mt-1 text-[11px] text-muted">
                          {alert.last_triggered_at ? relativeDate(alert.last_triggered_at) : "Belum pernah"}
                        </p>
                      </div>
                    </div>
                    {conditionMet && (
                      <p className="mt-2 text-[11px] text-accent">
                        Kondisi saat ini sudah terpenuhi — menunggu jendela notifikasi berikutnya.
                      </p>
                    )}
                    {alert.is_active && alert.last_triggered_at && (
                      <p className="mt-2 text-[11px] text-muted">
                        Notifikasi berikutnya dapat dikirim setelah 24 jam sejak pemicuan terakhir.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-8">
            <div className="flex items-end justify-between border-b border-line pb-3">
              <div>
                <p className="label-xs text-accent">Riwayat</p>
                <h2 className="mt-1 text-[17px] font-semibold tracking-tight">Notifikasi peringatan</h2>
              </div>
              <Link href="/dashboard" className="text-[11.5px] font-medium text-accent hover:underline">
                Semua notifikasi
              </Link>
            </div>
            <div className="mt-3 divide-y divide-line border border-line bg-surface">
              {notifications.map((notification) => (
                <div key={notification.id} className="px-5 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[11.5px] font-medium">{notification.title}</p>
                    <span className="shrink-0 text-[11px] uppercase tracking-[0.08em] text-muted">
                      {relativeDate(notification.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{notification.message}</p>
                </div>
              ))}
              {notifications.length === 0 && (
                <p className="px-5 py-6 text-[11px] text-muted">
                  Belum ada notifikasi peringatan. Buat peringatan dengan ambang yang sudah terlewati
                  untuk melihat contohnya.
                </p>
              )}
            </div>
          </div>
        </section>

        <aside className="space-y-4 lg:col-span-4">
          <AlertForm commodities={commodities} markets={markets} redirectTo="/alerts" />

          <div className="border border-line bg-surface p-5">
            <div className="flex items-center gap-2">
              <BellRing className="h-3.5 w-3.5 text-accent" />
              <p className="text-[11.5px] font-semibold">Cara kerja</p>
            </div>
            <ul className="mt-3 space-y-2 text-[11.5px] leading-relaxed text-muted">
              <li>· Peringatan dievaluasi saat data baru masuk, harga dikoreksi, atau laporan disetujui.</li>
              <li>· Satu peringatan tidak dikirim lebih dari sekali per 24 jam.</li>
              <li>· Peringatan “semua pasar” memakai observasi terbaru mana pun yang masuk lebih dulu.</li>
              <li>· Notifikasi saat ini hanya in-app; email dan push berada pada fase berikutnya.</li>
            </ul>
          </div>

          <div className="border border-line bg-lime-soft/40 p-5 text-[11px] leading-relaxed text-muted">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Tips</p>
            Gunakan ambang perubahan persen untuk menangkap lonjakan tanpa harus menebak level harga.
            Kombinasikan dengan watchlist agar konteks pasar tetap terlihat.
            <Link href="/dashboard" className="mt-2 block font-medium text-accent hover:underline">
              Buka watchlist
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
