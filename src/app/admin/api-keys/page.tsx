import Link from "next/link";
import { ArrowUpRight, KeyRound, ShieldCheck } from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { Badge } from "@/components/ui/badge";
import { ApiKeyForm } from "@/components/admin/api-key-form";
import { requireAdmin } from "@/lib/auth";
import { toggleApiKeyAction } from "@/lib/actions/api-keys";
import { getApiKeys } from "@/lib/queries";
import { apiKeyRequired } from "@/lib/config";
import { formatDateTime, relativeDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin — API Keys" };

export default async function ApiKeysPage() {
  await requireAdmin();
  const keys = getApiKeys();
  const active = keys.filter((key) => key.is_active).length;

  return (
    <>
      <AdminHeader
        eyebrow="Developer platform"
        title="API keys"
        description="Kelola akses ke API read-only v1. Key disimpan sebagai hash; nilai lengkap hanya tampil sekali saat dibuat."
        actions={
          <Link href="/api-docs" className="inline-flex h-9 items-center gap-1.5 border border-line-strong px-3.5 text-[11.5px] font-medium hover:border-primary">
            Dokumentasi API <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-4 text-[11.5px] text-muted">
        <span><span className="font-medium text-fg">{keys.length}</span> total key</span>
        <span><span className="font-medium text-fg">{active}</span> aktif</span>
        <span>
          Mode wajib key:{" "}
          <span className="font-medium text-fg">
            {apiKeyRequired() ? "aktif" : "nonaktif (akses anonim diizinkan)"}
          </span>
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <div className="overflow-x-auto border border-line bg-surface">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-canvas/50">
                  {["Nama", "Prefix", "Status", "Dibuat", "Terakhir dipakai", "Aksi"].map((header) => (
                    <th key={header} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted first:pl-5">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {keys.map((key) => (
                  <tr key={key.id} className="border-b border-line/70 text-[11px] last:border-b-0">
                    <td className="px-4 py-3 pl-5">
                      <div className="flex items-center gap-2">
                        <KeyRound className="h-3.5 w-3.5 text-muted" />
                        <span className="font-medium">{key.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-muted">{key.key_prefix}…</td>
                    <td className="px-4 py-3">
                      <Badge tone={key.is_active ? "forest" : "slate"}>
                        {key.is_active ? "Aktif" : "Dicabut"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-muted">{relativeDate(key.created_at)}</td>
                    <td className="px-4 py-3 text-[11px] text-muted">
                      {key.last_used_at ? relativeDate(key.last_used_at) : "Belum dipakai"}
                    </td>
                    <td className="px-4 py-3">
                      <form action={toggleApiKeyAction}>
                        <input type="hidden" name="id" value={key.id} />
                        <button
                          type="submit"
                          className="h-7 border border-line px-2 text-[11px] font-medium transition-colors hover:border-danger hover:text-danger"
                        >
                          {key.is_active ? "Cabut" : "Aktifkan"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
                {keys.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-[11px] text-muted">
                      Belum ada API key. Buat key pertama untuk integrasi aplikasi eksternal.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 border border-line bg-surface p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" />
              <p className="text-[11.5px] font-semibold">Kebijakan akses</p>
            </div>
            <ul className="mt-2.5 space-y-1.5 text-[11.5px] leading-relaxed text-muted">
              <li>· API hanya membaca data publik terverifikasi; tidak ada endpoint tulis.</li>
              <li>· Rate limit anonim 60 req/menit; dengan key 300 req/menit.</li>
              <li>· Setiap key memiliki hash unik; tidak ada cara memulihkan nilai lengkap.</li>
              <li>· Cabut key segera jika bocor atau tidak lagi digunakan.</li>
              <li>· Aktifkan <code className="font-mono">MERCATO_REQUIRE_API_KEY=true</code> untuk menutup akses anonim.</li>
            </ul>
            <p className="mt-3 border-t border-line pt-3 text-[11px] text-muted">
              Nilai <code className="font-mono">last_used_at</code> diperbarui saat key dipakai. Contoh
              terakhir: {keys.find((key) => key.last_used_at)?.last_used_at ? formatDateTime(keys.find((key) => key.last_used_at)!.last_used_at) : "belum ada"}.
            </p>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <ApiKeyForm />
          <div className="mt-4 border border-line bg-lime-soft/40 p-4 text-[11px] leading-relaxed text-muted">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Dokumentasi</p>
            Endpoint, parameter, contoh respons, dan batas akses dijelaskan pada halaman dokumentasi
            publik. API masih beta dan dapat berubah dengan pemberitahuan.
            <Link href="/api-docs" className="mt-2 block font-medium text-accent hover:underline">
              Buka dokumentasi API
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
