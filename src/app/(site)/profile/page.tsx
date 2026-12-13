import Link from "next/link";
import { ArrowUpRight, BellRing, Bookmark, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";
import { getMySubmissions, getWatchlist, contributorTier } from "@/lib/queries";
import { formatDate, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Profil" };

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const watchlist = getWatchlist(user.id);
  const submissions = getMySubmissions(user.id);
  const approved = submissions.filter((item) => item.status === "approved").length;
  const tier = contributorTier(approved);
  const initials = user.full_name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <>
      <PageHeader
        eyebrow="Akun"
        breadcrumb={[
          { href: "/dashboard", label: "Dashboard" },
          { href: "/profile", label: "Profil" },
        ]}
        title="Profil & preferensi."
        description="Kelola identitas akun, tinjau kontribusi, dan atur kanal notifikasi."
      />

      <div className="container-page grid gap-8 py-8 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <div className="border border-line bg-surface p-6">
            <div className="flex flex-wrap items-center gap-4">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-[18px] font-semibold text-ivory">
                {initials}
              </span>
              <div>
                <h2 className="text-[20px] font-semibold tracking-tight">{user.full_name}</h2>
                <p className="text-[12px] text-muted">{user.email}</p>
                <div className="mt-2 flex gap-2">
                  <Badge tone="forest">{user.role}</Badge>
                  <Badge tone="outline">Bergabung {formatDate(user.created_at)}</Badge>
                  <Badge tone={tier === "terverifikasi" ? "lime" : "outline"}>
                    {tier === "terverifikasi" ? "Kontributor terverifikasi" : tier === "aktif" ? "Kontributor aktif" : "Kontributor baru"}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-px border border-line bg-line">
              {[
                { label: "Watchlist", value: formatNumber(watchlist.length), icon: Bookmark },
                { label: "Laporan", value: formatNumber(submissions.length), icon: BellRing },
                { label: "Disetujui", value: formatNumber(approved), icon: ShieldCheck },
              ].map((item) => (
                <div key={item.label} className="bg-surface px-4 py-4">
                  <item.icon className="h-3.5 w-3.5 text-muted" />
                  <p className="tnum mt-3 text-[22px] font-semibold leading-none">{item.value}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.1em] text-muted">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-3 border-t border-line pt-4 text-[11.5px]">
              <div className="flex justify-between gap-4">
                <span className="text-muted">ID pengguna</span>
                <span className="break-all font-mono text-[11px]">{user.id}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted">Status akun</span>
                <span className="font-medium">Aktif</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted">Verifikasi email</span>
                <span className="text-muted">Belum tersedia pada versi demo</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
              <Link href="/dashboard" className="inline-flex h-9 items-center gap-1.5 bg-primary px-4 text-[11.5px] font-medium text-ivory hover:bg-band">
                Buka dashboard <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/settings" className="inline-flex h-9 items-center gap-1.5 border border-line-strong px-4 text-[11.5px] font-medium hover:border-primary">
                Pengaturan akun
              </Link>
              <form action={logoutAction}>
                <button type="submit" className="h-9 border border-line-strong px-4 text-[11.5px] font-medium text-muted hover:border-danger hover:text-danger">
                  Keluar dari akun
                </button>
              </form>
            </div>
          </div>
        </section>

        <aside className="space-y-4 lg:col-span-5">
          <div className="border border-line bg-surface p-5">
            <p className="label-xs">Privasi</p>
            <h2 className="mt-1 text-[15px] font-semibold">Data yang kami simpan</h2>
            <ul className="mt-3 space-y-2 text-[11.5px] leading-relaxed text-muted">
              <li>· Nama, email, dan hash kata sandi (scrypt) untuk autentikasi.</li>
              <li>· Watchlist dan riwayat laporan harga yang Anda kirim.</li>
              <li>· Percakapan asisten pasar yang tersimpan pada akun.</li>
              <li>· Log audit untuk tindakan administratif.</li>
            </ul>
            <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
              Laporan publik tidak menampilkan email kontributor. Versi demo tidak mengirim data
              pribadi ke layanan AI eksternal.
            </p>
          </div>

          <div className="border border-line bg-surface p-5">
            <p className="label-xs">Notifikasi</p>
            <h2 className="mt-1 text-[15px] font-semibold">Kanal aktif</h2>
            <div className="mt-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between border border-line px-3 py-2">
                <span>In-app</span>
                <Badge tone="forest">Aktif</Badge>
              </div>
              <div className="flex items-center justify-between border border-line px-3 py-2 text-muted">
                <span>Email</span>
                <Badge tone="outline">Fase berikutnya</Badge>
              </div>
              <div className="flex items-center justify-between border border-line px-3 py-2 text-muted">
                <span>Push notification</span>
                <Badge tone="outline">Fase berikutnya</Badge>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
