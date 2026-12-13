import Link from "next/link";
import { ArrowUpRight, KeyRound, ShieldCheck, Terminal } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { DemoNotice } from "@/components/demo-notice";
import { getCommodities } from "@/lib/queries";
import { readOnlyMode } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Developer API",
  description: "Akses data harga dan analitik MERCATO melalui API read-only.",
};

const endpoints = [
  { method: "GET", path: "/api/v1/commodities", copy: "Daftar komoditas + harga rata-rata terbaru. Filter: category, q." },
  { method: "GET", path: "/api/v1/commodities/{slug}", copy: "Detail komoditas, statistik 30 hari, harga per pasar, histori." },
  { method: "GET", path: "/api/v1/prices/latest", copy: "Observasi terbaru per pasar. Filter: commodity, market_id, region_id." },
  { method: "GET", path: "/api/v1/prices/history", copy: "Rata-rata harian. Wajib: commodity. Opsional: market_id, days (1–365)." },
  { method: "GET", path: "/api/v1/markets", copy: "Daftar pasar. Filter: region_id." },
  { method: "GET", path: "/api/v1/regions", copy: "Daftar provinsi pilot." },
  { method: "GET", path: "/api/v1/analytics/trends", copy: "Tren, volatilitas, sebaran, estimasi. Filter: direction=up|down, limit." },
  { method: "GET", path: "/api/v1/analytics/comparison", copy: "Perbandingan harga antarpasar. Wajib: commodity." },
  { method: "GET", path: "/api/v1/export/prices", copy: "Unduh CSV. Filter: commodity, market_id, from, to. Maks. 5.000 baris." },
];

export default function ApiDocsPage() {
  const commodity = getCommodities()[0];

  return (
    <>
      <PageHeader
        eyebrow="Developer API · v1"
        title="Data pasar, untuk aplikasi Anda."
        description="API read-only untuk mengakses katalog komoditas, observasi harga terbaru, histori, perbandingan, dan ringkasan analitik. Semua respons menyertakan catatan dataset dan waktu pembuatan."
        meta={
          <>
            <span className="inline-flex items-center gap-1.5"><Terminal className="h-3 w-3" /> REST · JSON</span>
            <span className="text-line-strong">·</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3 w-3" /> Rate limited</span>
            <span className="text-line-strong">·</span>
            <span>Base URL <code className="font-mono text-[11px]">/api/v1</code></span>
          </>
        }
        aside={<DemoNotice compact className="max-w-sm" />}
      />

      <div className="container-page grid gap-8 py-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <section>
            <div className="flex items-end justify-between border-b border-line pb-3">
              <div>
                <p className="label-xs text-accent">Referensi</p>
                <h2 className="mt-1 text-[20px] font-semibold tracking-tight">Endpoint tersedia</h2>
              </div>
              <Badge tone="outline">v1 · beta</Badge>
            </div>
            <div className="mt-4 divide-y divide-line border border-line bg-surface">
              {endpoints.map((endpoint) => (
                <div key={endpoint.path} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="w-10 shrink-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">
                    {endpoint.method}
                  </span>
                  <code className="shrink-0 font-mono text-[11px] font-medium">{endpoint.path}</code>
                  <span className="text-[11.5px] leading-relaxed text-muted sm:ml-auto sm:max-w-[280px] sm:text-right">
                    {endpoint.copy}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="border-b border-line pb-3">
              <p className="label-xs text-accent">Autentikasi</p>
              <h2 className="mt-1 text-[20px] font-semibold tracking-tight">API key</h2>
            </div>
            <div className="mt-4 space-y-3 border border-line bg-surface p-5 text-[11.5px] leading-relaxed text-muted">
              <p>
                Akses anonim tersedia hanya bila <code className="font-mono">MERCATO_REQUIRE_API_KEY=false</code>.
                Di produksi, API key wajib secara default. Untuk penggunaan rutin, buat key dari panel admin
                dan kirim melalui header:
              </p>
              <pre className="overflow-x-auto border border-line bg-ink p-3 font-mono text-[11.5px] text-ivory">
{`Authorization: Bearer mk_live_xxxxxxxxxxxxxxxxx`}
              </pre>
              <p>
                Key disimpan sebagai hash; nilai lengkap hanya ditampilkan sekali saat dibuat. Key dapat
                dicabut kapan saja. Di produksi, seluruh endpoint mewajibkan key kecuali
                <code className="font-mono">MERCATO_REQUIRE_API_KEY=false</code> diset eksplisit.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {readOnlyMode() ? (
                  <p className="text-[11.5px] text-muted">
                    Mode demo read-only: API dapat diakses tanpa key; pembuatan key dinonaktifkan.
                  </p>
                ) : (
                  <>
                    <Link href="/admin/api-keys" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:underline">
                      Kelola API key <ArrowUpRight className="h-3 w-3" />
                    </Link>
                    <Link href="/login?next=%2Fadmin%2Fapi-keys" className="inline-flex items-center gap-1 text-[11.5px] text-muted hover:text-fg">
                      Masuk sebagai admin
                    </Link>
                  </>
                )}
              </div>
            </div>
          </section>

          <section>
            <div className="border-b border-line pb-3">
              <p className="label-xs text-accent">Contoh</p>
              <h2 className="mt-1 text-[20px] font-semibold tracking-tight">Permintaan & respons</h2>
            </div>
            <div className="mt-4 space-y-3">
              <pre className="overflow-x-auto border border-line bg-ink p-4 font-mono text-[11.5px] leading-relaxed text-ivory">
{`curl "http://localhost:3000/api/v1/prices/history?commodity=${commodity?.slug ?? "beras-premium"}&days=30"

{
  "data": {
    "commodity": "${commodity?.name ?? "Beras Premium"}",
    "unit": "kg",
    "days": 30,
    "series": [{ "date": "2026-12-12", "price": 15300, "markets": 16 }],
    "statistics": { "average": 15120, "changePct": 0.8, "volatility": 0.3 }
  },
  "meta": {
    "generated_at": "2026-12-12T10:00:00.000Z",
    "dataset": "mercato-demo",
    "note": "Dataset demonstrasi MERCATO..."
  }
}`}
              </pre>
              <pre className="overflow-x-auto border border-line bg-ink p-4 font-mono text-[11.5px] leading-relaxed text-ivory">
{`curl -H "Authorization: Bearer mk_live_..." \\
  "http://localhost:3000/api/v1/export/prices?commodity=beras-premium&from=2026-11-01" \\
  -o mercato-beras.csv`}
              </pre>
            </div>
          </section>

          <section className="border border-line bg-lime-soft/40 p-5">
            <p className="label-xs text-accent">Ketentuan penggunaan</p>
            <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-muted">
              <li>· Data demo tidak boleh dipublikasikan sebagai harga resmi atau data terkini.</li>
              <li>· Cantumkan atribusi sumber (Panel Harga Pangan, PIHPS, kontribusi komunitas) saat menampilkan data.</li>
              <li>· Jangan menggunakan API untuk scraping agresif; patuhi batas permintaan.</li>
              <li>· Endpoint dapat berubah selama fase beta; gunakan versi <code className="font-mono">/v1</code>.</li>
            </ul>
          </section>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="border border-line bg-surface p-5">
            <p className="label-xs">Batas akses</p>
            <div className="mt-3 space-y-2.5 text-[11px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Anonim (jika diizinkan)</span>
                <span className="tnum font-medium">60 req/menit</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Dengan API key</span>
                <span className="tnum font-medium">300 req/menit</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Format</span>
                <span className="font-medium">JSON · UTF-8</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">Cache</span>
                <span className="font-medium">60 detik</span>
              </div>
            </div>
            <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
              Rate limit disimpan di database dan bertahan setelah restart. Untuk skala besar,
              pindahkan ke Redis/edge gateway.
            </p>
          </div>

          <div className="border border-line bg-surface p-5">
            <div className="flex items-center gap-2">
              <KeyRound className="h-3.5 w-3.5 text-accent" />
              <p className="text-[11.5px] font-semibold">Pola integrasi</p>
            </div>
            <ol className="mt-3 space-y-2 text-[11.5px] leading-relaxed text-muted">
              <li>1. Ambil katalog komoditas sekali, simpan slug-nya.</li>
              <li>2. Polling harga terbaru atau histori sesuai kebutuhan.</li>
              <li>3. Simpan <code className="font-mono">observation_date</code> dan sumber di sisi Anda.</li>
              <li>4. Tampilkan keterbatasan data kepada pengguna akhir.</li>
            </ol>
          </div>

          <div className="border border-line bg-surface p-5 text-[11px] leading-relaxed text-muted">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Butuh bantuan?</p>
            API ini masih beta. Untuk kebutuhan integrasi khusus, gunakan halaman kontak pada fase
            produksi atau hubungi administrator platform.
          </div>
        </aside>
      </div>
    </>
  );
}
