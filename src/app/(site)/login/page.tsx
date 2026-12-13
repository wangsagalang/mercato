import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { getCurrentUser } from "@/lib/auth";
import { getSummary } from "@/lib/queries";
import { demoMode, readOnlyMode } from "@/lib/config";
import { formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Masuk" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/dashboard";
  if (readOnlyMode()) {
    return (
      <div className="container-page py-12 md:py-16">
        <p className="label-xs text-accent">Mode demo read-only</p>
        <h1 className="display mt-2 max-w-2xl text-[clamp(34px,4.4vw,52px)]">
          Login dinonaktifkan.
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
          Situs ini adalah demo portofolio read-only. Semua halaman harga, perbandingan, intelijen,
          dan asisten bisa dibuka tanpa akun. Fitur tulis seperti login, laporan komunitas, dan admin
          dinonaktifkan.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href="/overview">Lihat ikhtisar</ButtonLink>
          <ButtonLink href="/prices" variant="outline">Jelajahi harga</ButtonLink>
        </div>
      </div>
    );
  }
  const user = await getCurrentUser();
  if (user) redirect(next.startsWith("/") ? next : "/dashboard");
  const summary = getSummary();
  const showDemo = demoMode();

  return (
    <div className="container-page py-8 md:py-12">
      <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-0">
        <aside className="lg:pr-12">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <Logo />
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
              Akses akun / 01
            </span>
          </div>

          <p className="label-xs mt-10 text-accent">MERCATO account</p>
          <h1 className="display mt-4 max-w-lg text-[clamp(38px,4.4vw,58px)]">
            Satu akun untuk pasar yang bisa diperiksa.
          </h1>
          <p className="mt-5 max-w-md text-[12.5px] leading-relaxed text-muted">
            Simpan watchlist, kelola laporan harga, dan lanjutkan percakapan dengan analis data
            MERCATO. Setiap angka tetap membawa sumber dan tanggalnya.
          </p>

          <ol className="mt-8 border-y border-line">
            {[
              "Pantau komoditas dan pasar pilihan Anda",
              "Kirim laporan harga dari lapangan",
              "Riwayat pertanyaan asisten pasar",
            ].map((item, index) => (
              <li
                key={item}
                className="flex items-baseline gap-3 border-b border-line py-3 last:border-b-0"
              >
                <span className="font-mono text-[11px] text-accent">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-[12.5px]">{item}</span>
              </li>
            ))}
          </ol>

          <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-2 font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
            <div>
              <dt className="inline">Komoditas </dt>
              <dd className="inline font-medium text-fg">{formatNumber(summary.commodity_count)}</dd>
            </div>
            <div>
              <dt className="inline">Pasar </dt>
              <dd className="inline font-medium text-fg">{summary.market_count}</dd>
            </div>
            <div>
              <dt className="inline">Provinsi </dt>
              <dd className="inline font-medium text-fg">{summary.region_count}</dd>
            </div>
          </dl>

          <p className="mt-8 max-w-sm border-l-2 border-accent pl-3 font-mono text-[11px] leading-relaxed text-muted">
            {showDemo ? (
              <>
                Akun demo: <span className="text-fg">demo@mercato.id</span> ·{" "}
                <span className="text-fg">Mercato123!</span>
              </>
            ) : (
              <>Masuk dengan akun yang diberikan administrator.</>
            )}
          </p>
        </aside>

        <div className="lg:border-l lg:border-line lg:pl-12">
          <div className="mx-auto max-w-sm">
            <div className="flex items-baseline justify-between border-b border-line pb-2">
              <p className="label-xs text-accent">Masuk</p>
              <span className="font-mono text-[11px] text-muted">Sesi 30 hari</span>
            </div>
            <h2 className="display mt-4 text-[32px]">Masuk ke MERCATO</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Gunakan akun yang sudah terdaftar. Sesi disimpan sebagai cookie aman selama 30 hari.
            </p>
            <div className="mt-7">
              <LoginForm next={next.startsWith("/") ? next : "/dashboard"} showDemo={showDemo} />
            </div>
            <div className="mt-8 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
              Halaman ini adalah demonstrasi produk. Jangan menggunakan kata sandi yang sama dengan
              akun layanan lain.{" "}
              <Link
                href="/register"
                className="inline-flex items-center gap-0.5 font-medium text-accent hover:underline"
              >
                Buat akun baru <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
