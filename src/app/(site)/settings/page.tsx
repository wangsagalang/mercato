import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { PasswordForm, ProfileForm } from "@/components/account/settings-forms";
import { requireUser } from "@/lib/auth";
import { getPriceAlerts, getUserContribution, getUserSessions } from "@/lib/queries";
import { formatNumber, relativeDate } from "@/lib/format";
import { contributorTier } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata = { title: "Pengaturan Akun" };

const tierLabel = { baru: "Kontributor baru", aktif: "Kontributor aktif", terverifikasi: "Kontributor terverifikasi" };

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const sessions = getUserSessions(user.id);
  const contribution = getUserContribution(user.id);
  const alerts = getPriceAlerts(user.id);
  const tier = contributorTier(Number(contribution.approved ?? 0));

  return (
    <>
      <PageHeader
        eyebrow="Akun"
        breadcrumb={[
          { href: "/dashboard", label: "Dashboard" },
          { href: "/profile", label: "Profil" },
          { href: "/settings", label: "Pengaturan" },
        ]}
        title="Pengaturan akun."
        description="Perbarui identitas, kelola kata sandi, dan tinjau keamanan sesi."
        meta={
          <>
            <span>{formatNumber(sessions.count)} sesi aktif</span>
            <span className="text-line-strong">·</span>
            <span>Status kontributor: {tierLabel[tier]}</span>
            <span className="text-line-strong">·</span>
            <span>{formatNumber(alerts.length)} peringatan harga</span>
          </>
        }
      />

      <div className="container-page grid gap-6 py-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <ProfileForm fullName={user.full_name} />
          <PasswordForm />
        </div>

        <aside className="space-y-4 lg:col-span-5">
          <div className="border border-line bg-surface p-5">
            <p className="label-xs">Keamanan sesi</p>
            <h2 className="mt-1 text-[15px] font-semibold">Sesi aktif</h2>
            <div className="mt-3 space-y-2 text-[11.5px]">
              <div className="flex justify-between gap-3">
                <span className="text-muted">Jumlah sesi</span>
                <span className="tnum font-medium">{sessions.count}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted">Sesi dibuat</span>
                <span className="font-medium">
                  {sessions.last_created_at ? relativeDate(sessions.last_created_at) : "—"}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted">Masa berlaku</span>
                <span className="font-medium">30 hari</span>
              </div>
            </div>
            <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
              Mengubah kata sandi akan mengeluarkan semua sesi lain. Gunakan tombol “keluar dari semua
              perangkat” jika Anda mencurigai akses tidak dikenal.
            </p>
          </div>

          <div className="border border-line bg-surface p-5">
            <p className="label-xs">Kontribusi</p>
            <div className="mt-2 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">{tierLabel[tier]}</h2>
              <span className="tnum text-[13px] font-semibold">{formatNumber(contribution.approved)} disetujui</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Tingkat kontributor dihitung dari laporan yang disetujui (≥3 aktif, ≥10 terverifikasi).
              Status ini membantu moderasi, tetapi data tetap diverifikasi secara manusiawi.
            </p>
            <Link href="/community" className="mt-3 inline-block text-[11.5px] font-medium text-accent hover:underline">
              Riwayat kontribusi
            </Link>
          </div>

          <div className="border border-line bg-surface p-5 text-[11px] leading-relaxed text-muted">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Legal & privasi</p>
            <div className="flex flex-col gap-1.5">
              <Link href="/privacy" className="text-accent hover:underline">Kebijakan privasi</Link>
              <Link href="/terms" className="text-accent hover:underline">Syarat penggunaan</Link>
              <Link href="/api-docs" className="text-accent hover:underline">Developer API</Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
