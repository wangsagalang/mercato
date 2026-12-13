import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/register-form";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { getCurrentUser } from "@/lib/auth";
import { readOnlyMode } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata = { title: "Daftar" };

export default async function RegisterPage() {
  if (readOnlyMode()) {
    return (
      <div className="container-page py-12 md:py-16">
        <p className="label-xs text-accent">Mode demo read-only</p>
        <h1 className="display mt-2 max-w-2xl text-[clamp(34px,4.4vw,52px)]">
          Pendaftaran dinonaktifkan.
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
          Demo portofolio ini tidak menyimpan akun baru. Anda tetap bisa membuka seluruh data harga,
          perbandingan pasar, intelijen, dan asisten tanpa masuk.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href="/overview">Lihat ikhtisar</ButtonLink>
          <ButtonLink href="/prices" variant="outline">Jelajahi harga</ButtonLink>
        </div>
      </div>
    );
  }

  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="container-page py-8 md:py-12">
      <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-0">
        <aside className="lg:pr-12">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <Logo />
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
              Pendaftaran / 02
            </span>
          </div>

          <p className="label-xs mt-10 text-accent">Bergabung</p>
          <h1 className="display mt-4 max-w-md text-[clamp(36px,4.2vw,54px)]">
            Pasar lebih jelas ketika datanya bisa dibaca bersama.
          </h1>
          <p className="mt-5 max-w-md text-[12.5px] leading-relaxed text-muted">
            Buat akun untuk memantau harga, berkontribusi pada data pasar, dan memakai analisis yang
            transparan.
          </p>

          <ol className="mt-8 border-y border-line">
            {[
              "Watchlist harga per pasar",
              "Laporan harga dengan alur moderasi",
              "Akses riwayat asisten pasar",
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

          <p className="mt-8 max-w-sm font-mono text-[11px] uppercase leading-relaxed tracking-[0.04em] text-muted">
            MERCATO tidak menjual data pribadi. Kontribusi harga ditampilkan tanpa identitas pribadi
            yang tidak diperlukan.
          </p>
        </aside>

        <div className="lg:border-l lg:border-line lg:pl-12">
          <div className="mx-auto max-w-md">
            <div className="flex items-baseline justify-between border-b border-line pb-2">
              <p className="label-xs text-accent">Akun baru</p>
              <span className="font-mono text-[11px] text-muted">Gratis · demo</span>
            </div>
            <h2 className="display mt-4 text-[32px]">Daftar ke MERCATO</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Gratis untuk penggunaan dasar. Tidak perlu verifikasi email pada versi demonstrasi ini.
            </p>
            <div className="mt-7">
              <RegisterForm />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
