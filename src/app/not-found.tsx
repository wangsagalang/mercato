import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-6">
      <div className="w-full max-w-lg border border-line bg-surface p-8 text-center">
        <div className="flex justify-center"><Logo /></div>
        <p className="mt-8 text-[11px] uppercase tracking-[0.16em] text-accent">404 · Tidak ditemukan</p>
        <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.03em]">Halaman ini tidak ada.</h1>
        <p className="mt-3 text-[12px] leading-relaxed text-muted">
          Tautan mungkin sudah berubah atau data yang Anda cari belum tersedia. Coba mulai dari
          ikhtisar pasar atau katalog harga.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/overview" className="inline-flex h-10 items-center bg-primary px-4 text-[12px] font-medium text-ivory hover:bg-band">
            Ikhtisar pasar
          </Link>
          <Link href="/prices" className="inline-flex h-10 items-center border border-line-strong px-4 text-[12px] font-medium hover:border-primary">
            Jelajahi harga
          </Link>
        </div>
      </div>
    </div>
  );
}
