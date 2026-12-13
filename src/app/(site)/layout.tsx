import { getCurrentUser } from "@/lib/auth";
import { getDataHealth } from "@/lib/queries";
import { readOnlyMode, siteUrl } from "@/lib/config";
import { SiteHeader } from "@/components/site/header";
import { Ticker } from "@/components/site/ticker";
import { SiteFooter } from "@/components/site/footer";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const health = getDataHealth();
  const readOnly = readOnlyMode();
  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-primary focus:px-4 focus:py-2 focus:text-[12px] focus:font-medium focus:text-ivory"
      >
        Lewati ke konten utama
      </a>
      <SiteHeader
        user={user ? { full_name: user.full_name, role: user.role } : null}
        todayLabel={todayLabel}
        readOnly={readOnly}
      />
      <Ticker />
      {health.isStale && (
        <div className="border-b border-warning/30 bg-warning-soft">
          <div className="container-page flex flex-wrap items-center justify-between gap-2 py-2 text-[11.5px] leading-relaxed text-warning">
            <p>
              <span className="font-semibold">Data contoh berhenti pada {formatDate(health.latestDate)}</span>
              {health.daysOld !== null ? ` (${health.daysOld} hari lalu)` : ""}. Angka ditampilkan
              sebagai histori, bukan harga hari ini.
            </p>
            {!readOnly && (
              <span className="text-[11px] uppercase tracking-[0.1em] text-warning/80">
                Admin: perbarui data melalui impor atau seed
              </span>
            )}
          </div>
        </div>
      )}
      <main id="main-content" className="flex-1">{children}</main>
      <SiteFooter isStaff={user?.role === "admin" || user?.role === "moderator"} readOnly={readOnly} />
    </div>
  );
}
