import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, todayWIB } from "@/lib/format";

export function DemoNotice({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border border-line bg-highlight-soft/60 px-4 py-3 text-[12px] leading-relaxed text-fg",
        className,
      )}
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
      <p>
        <span className="font-semibold">Dataset Demonstrasi.</span>{" "}
        {compact ? (
          <>Angka dihasilkan dari data contoh terstruktur, bukan kutipan harga resmi terkini.</>
        ) : (
          <>
            Seluruh harga pada versi ini dihasilkan dari seed data contoh yang terstruktur untuk
            memperlihatkan kemampuan platform — bukan kutipan resmi harga pasar terkini. Setiap baris
            tetap menyertakan sumber, tanggal observasi, dan status verifikasi. Diperbarui{" "}
            {formatDate(todayWIB())}.
          </>
        )}
      </p>
    </div>
  );
}
