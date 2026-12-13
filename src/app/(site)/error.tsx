"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container-page py-16">
      <div className="mx-auto max-w-lg border border-danger/30 bg-surface p-8 text-center">
        <AlertTriangle className="mx-auto h-6 w-6 text-danger" />
        <h1 className="mt-4 text-[22px] font-semibold tracking-tight">Halaman gagal dimuat</h1>
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          Terjadi kesalahan saat mengambil data pasar. Data Anda tidak hilang. Coba muat ulang
          halaman; jika berulang, kembali ke ikhtisar.
        </p>
        {error.digest && <p className="mt-2 font-mono text-[11px] text-muted">Ref: {error.digest}</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 items-center bg-primary px-4 text-[12px] font-medium text-ivory hover:bg-band"
          >
            Coba lagi
          </button>
          <Link href="/overview" className="inline-flex h-10 items-center border border-line-strong px-4 text-[12px] font-medium hover:border-primary">
            Kembali ke ikhtisar
          </Link>
        </div>
      </div>
    </div>
  );
}
