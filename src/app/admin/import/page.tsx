import Link from "next/link";
import { ArrowUpRight, CircleCheck, CircleX } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { CsvImportForm } from "@/components/admin/csv-import-form";
import { requireAdmin } from "@/lib/auth";
import { getRecentImports } from "@/lib/queries";
import { formatDateTime, formatNumber, relativeDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — Impor CSV" };

const columns = [
  { name: "commodity", required: true, copy: "Slug atau nama komoditas. Contoh: beras-premium" },
  { name: "market", required: true, copy: "Slug atau nama pasar. Contoh: pasar-johar" },
  { name: "price", required: true, copy: "Harga rupiah bulat. Contoh: 15400 atau 15.400" },
  { name: "unit", required: false, copy: "Satuan; harus sama dengan satuan default komoditas" },
  { name: "date", required: true, copy: "Tanggal observasi YYYY-MM-DD atau DD/MM/YYYY" },
  { name: "source", required: false, copy: "Nama sumber persis; default: Input Manual Admin" },
  { name: "reference", required: false, copy: "Catatan referensi baris" },
];

export default async function AdminImportPage() {
  await requireAdmin();
  const imports = getRecentImports(6);

  return (
    <>
      <AdminHeader
        eyebrow="Data pipeline"
        title="Impor data harga"
        description="Masukkan data historis atau hasil rekonsiliasi sumber secara massal. Semua baris melewati validasi server."
        actions={
          <Link href="/admin/prices" className="inline-flex h-9 items-center gap-1.5 border border-line-strong px-3.5 text-[11.5px] font-medium hover:border-primary">
            Data harga <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <CsvImportForm />

          <div className="mt-6 border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Log impor</p>
              <h2 className="mt-1 text-[14px] font-semibold">Riwayat proses</h2>
            </div>
            <div className="divide-y divide-line">
              {imports.map((item) => {
                let parsed: Record<string, unknown> = {};
                try {
                  parsed = item.new_values ? JSON.parse(item.new_values) : {};
                } catch {
                  parsed = {};
                }
                return (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[11.5px]">
                    <div>
                      <p className="font-medium">
                        {formatNumber(Number(parsed.inserted ?? 0))} masuk · {formatNumber(Number(parsed.duplicates ?? 0))} duplikat ·{" "}
                        {formatNumber(Number(parsed.rejected ?? 0))} ditolak
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {item.actor_name ?? "sistem"} · {String(parsed.file ?? "file")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-muted" title={formatDateTime(item.created_at)}>{relativeDate(item.created_at)}</p>
                    </div>
                  </div>
                );
              })}
              {imports.length === 0 && <p className="px-5 py-6 text-[11px] text-muted">Belum ada impor tercatat.</p>}
            </div>
          </div>
        </div>

        <aside className="min-w-0 space-y-4 lg:col-span-4">
          <div className="border border-line bg-surface">
            <div className="border-b border-line px-5 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Format</p>
              <h2 className="mt-1 text-[13px] font-semibold">Kolom yang diterima</h2>
            </div>
            <div className="divide-y divide-line">
              {columns.map((column) => (
                <div key={column.name} className="px-5 py-2.5">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[11.5px] font-medium">{column.name}</p>
                    {column.required ? (
                      <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.08em] text-danger">
                        <CircleX className="h-2.5 w-2.5" /> wajib
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.08em] text-muted">
                        <CircleCheck className="h-2.5 w-2.5" /> opsional
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{column.copy}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-line bg-lime-soft/40 p-5">
            <p className="label-xs text-accent">Aturan validasi</p>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted">
              <li>· Harga &gt; 0 dan ≤ Rp 50.000.000.</li>
              <li>· Tanggal tidak boleh di masa depan.</li>
              <li>· Satuan harus sama dengan komoditas.</li>
              <li>· Duplikat dilewati tanpa menggagalkan baris lain.</li>
              <li>· Sumber tidak dikenal → fallback input manual.</li>
              <li>· Status verifikasi awal: verified (input admin).</li>
            </ul>
          </div>

          <div className="border border-line bg-surface p-5 text-[11px] leading-relaxed text-muted">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Catatan</p>
            Impor massal tidak boleh digunakan untuk menimpa data tanpa jejak. Untuk koreksi satu
            baris, gunakan halaman edit agar audit log mencatat nilai lama dan baru.
          </div>
        </aside>
      </div>
    </>
  );
}
