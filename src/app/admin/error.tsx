"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="border border-danger/30 bg-surface p-8">
      <AlertTriangle className="h-5 w-5 text-danger" />
      <h1 className="mt-3 text-[20px] font-semibold tracking-tight">Panel gagal memuat data</h1>
      <p className="mt-2 max-w-lg text-[11.5px] leading-relaxed text-muted">
        Tindakan mungkin belum tersimpan. Periksa kembali data sebelum mengulang. Kesalahan ini tidak
        mengubah audit log kecuali aksi sudah berhasil di server.
      </p>
      {error.digest && <p className="mt-2 font-mono text-[11px] text-muted">Ref: {error.digest}</p>}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => reset()} className="h-9 bg-primary px-4 text-[11.5px] font-medium text-ivory hover:bg-band">
          Coba lagi
        </button>
        <Link href="/admin" className="inline-flex h-9 items-center border border-line-strong px-4 text-[11.5px] font-medium hover:border-primary">
          Ke ringkasan admin
        </Link>
      </div>
    </div>
  );
}
