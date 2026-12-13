import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Change } from "@/components/ui/change";
import { DemoNotice } from "@/components/demo-notice";
import { PriceChart } from "@/components/charts/price-chart";
import { readOnlyMode } from "@/lib/config";
import { formatDate, formatIDR, formatNumber } from "@/lib/format";
import {
  getCommodityMarketLatest,
  getCommoditySeries,
  getCommoditySnapshots,
  getHighlights,
  getSummary,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

const modules = [
  {
    index: "01",
    title: "Ikhtisar pasar",
    description: "Ringkasan nasional, sorotan pergerakan, dan sebaran harga antarpasar.",
    href: "/overview",
  },
  {
    index: "02",
    title: "Eksplorasi harga",
    description: "28 komoditas lintas kategori, wilayah, dan pasar dengan sumber tiap baris.",
    href: "/prices",
  },
  {
    index: "03",
    title: "Perbandingan pasar",
    description: "Satu komoditas di banyak pasar: nominal, persentase, dan sebaran.",
    href: "/compare",
  },
  {
    index: "04",
    title: "Intelijen pasar",
    description: "Tren, anomali statistik, dan estimasi dengan tingkat ketidakpastian.",
    href: "/intelligence",
  },
  {
    index: "05",
    title: "Asisten pasar",
    description: "Pertanyaan bahasa sehari-hari, dihitung backend, disertai sitasi.",
    href: "/assistant",
  },
  {
    index: "06",
    title: "Laporan komunitas",
    description: "Kontribusi lapangan lewat validasi, deduplikasi, dan moderasi.",
    href: "/community",
  },
];

const pipeline = [
  { title: "Sumber", copy: "Panel Harga Pangan, PIHPS, laporan komunitas, input admin." },
  { title: "Validasi", copy: "Kelengkapan field, rentang harga, tanggal, dan satuan." },
  { title: "Normalisasi", copy: "Satuan, wilayah, dan struktur observasi yang konsisten." },
  { title: "Analisis", copy: "Rata-rata, perubahan, volatilitas, anomali, baseline estimasi." },
  { title: "Keputusan", copy: "Disajikan dengan periode, lokasi, dan sumber." },
];

function SectionHead({
  label,
  title,
  note,
}: {
  label: string;
  title: string;
  note?: string;
}) {
  return (
    <header className="pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-xs text-accent">{label}</p>
          <h2 className="display mt-2 max-w-xl text-[clamp(24px,3vw,32px)]">{title}</h2>
        </div>
        {note && <p className="max-w-xs text-[12px] leading-relaxed text-muted">{note}</p>}
      </div>
    </header>
  );
}

export default function LandingPage() {
  const summary = getSummary();
  const snapshots = getCommoditySnapshots();
  const highlighted = getHighlights();
  const readOnly = readOnlyMode();
  const spotlight = snapshots.find((s) => s.slug === "cabai-rawit-merah") ?? snapshots[0];
  const series = spotlight ? getCommoditySeries(spotlight.id, 30) : [];
  const markets = spotlight
    ? [...getCommodityMarketLatest(spotlight.id)].sort((a, b) => b.price - a.price).slice(0, 4)
    : [];

  const board = [...snapshots]
    .filter((item) => item.latest_avg !== null)
    .sort((a, b) => Math.abs(b.change_pct ?? 0) - Math.abs(a.change_pct ?? 0))
    .slice(0, 8);

  const change = spotlight?.change_pct ?? null;
  const primarySource = spotlight
    ? spotlight.source_names
        .split(",")
        .map((source) => source.trim())
        .find((source) => /pihps|panel harga/i.test(source)) ?? spotlight.source_names.split(",")[0]
    : "";
  const spread =
    spotlight?.latest_min && spotlight.latest_max
      ? ((spotlight.latest_max - spotlight.latest_min) / spotlight.latest_min) * 100
      : null;

  const headline = spotlight
    ? change === null
      ? spotlight.name
      : `${spotlight.name} ${change >= 0 ? "naik" : "turun"} ${Math.abs(change).toFixed(1).replace(".", ",")}% dalam sepekan.`
    : "Harga pasar hari ini.";

  return (
    <>
      {/* Kaki halaman depan */}
      <div className="container-page pt-4">
        <div className="ios-group divide-y divide-line">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
            <span className="text-accent">Halaman depan · data contoh</span>
            <span>
              {formatNumber(summary.commodity_count)} komoditas · {summary.market_count} pasar ·{" "}
              {summary.region_count} provinsi
            </span>
            <span>{formatNumber(summary.observation_count)} observasi · {summary.source_count} sumber</span>
            <span>Diperbarui {formatDate(summary.latest_date)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
            <span className="text-accent">Mulai dari sini</span>
            <Link href="/prices" className="hover:text-fg">01 Cek harga</Link>
            <span aria-hidden>→</span>
            <Link href="/compare" className="hover:text-fg">02 Bandingkan pasar</Link>
            <span aria-hidden>→</span>
            <Link href="/intelligence" className="hover:text-fg">03 Baca tren</Link>
          </div>
        </div>
      </div>

      {/* Berita utama */}
      <section className="container-page grid gap-4 pb-6 pt-4 lg:grid-cols-12">
        <div className="ios-card min-w-0 p-4 md:p-7 lg:col-span-7">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <p className="label-xs">Harga pangan · {formatDate(summary.latest_date)}</p>
          </div>
          <h1 className="display mt-4 max-w-[19ch] text-[clamp(32px,4.2vw,52px)]">{headline}</h1>
          {spotlight && (
            <>
              <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-muted">
                Rata-rata nasional <strong className="font-semibold text-fg">{formatIDR(spotlight.latest_avg)}</strong> per{" "}
                {spotlight.unit_symbol} dari {spotlight.market_count} pasar.
                {spread !== null && spotlight.latest_min !== null && spotlight.latest_max !== null ? (
                  <> Rentang harga {formatIDR(spotlight.latest_min)}–{formatIDR(spotlight.latest_max)} (selisih {spread.toFixed(1).replace(".", ",")}%).</>
                ) : null}
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[11px] uppercase tracking-[0.04em] text-muted">
                <span>Sumber: {primarySource || "—"}</span>
                <span>Observasi: {formatDate(spotlight.last_observed_at?.slice(0, 10))}</span>
                <span>Status: terverifikasi</span>
              </div>
              <div className="mt-3 min-w-0 overflow-hidden rounded-2xl bg-canvas/70 p-2">
                <PriceChart data={series} unit={spotlight.unit_symbol} height={230} />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-muted">
                  30 hari · rata-rata harian antarpasar
                </p>
                <Link
                  href={`/prices/${spotlight.slug}`}
                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent hover:text-accent-strong"
                >
                  Buka detail komoditas <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </>
          )}
        </div>

        <aside className="ios-card min-w-0 p-5 lg:col-span-5 lg:self-start">
          <div className="flex items-baseline justify-between border-b border-line pb-3">
            <h2 className="text-[15px] font-semibold">Papan harga</h2>
            <span className="label-xs">8 pergerakan terbesar</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[360px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 font-mono text-[10.5px] font-normal uppercase tracking-[0.04em] text-muted">Komoditas</th>
                  <th scope="col" className="py-2 text-right font-mono text-[10.5px] font-normal uppercase tracking-[0.04em] text-muted">Harga</th>
                  <th scope="col" className="py-2 text-right font-mono text-[10.5px] font-normal uppercase tracking-[0.04em] text-muted">7 hari</th>
                </tr>
              </thead>
              <tbody>
                {board.map((item) => (
                  <tr key={item.id} className="border-b border-line/70 transition-colors last:border-b-0 hover:bg-canvas/60">
                    <td className="py-2 pr-2">
                      <Link href={`/prices/${item.slug}`} className="group flex items-baseline gap-2">
                        <span className="truncate text-[12.5px] font-medium group-hover:text-accent">{item.name}</span>
                        <span className="hidden shrink-0 font-mono text-[10.5px] uppercase tracking-[0.02em] text-muted/70 sm:inline">
                          {item.unit_symbol}
                        </span>
                      </Link>
                    </td>
                    <td className="tnum py-2 text-right text-[12.5px]">{formatIDR(item.latest_avg)}</td>
                    <td className="py-2 text-right">
                      <Change value={item.change_pct} className="justify-end text-[12px]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.04em] text-muted">8 dari {summary.commodity_count} komoditas</span>
            <Link href="/prices" className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:text-accent-strong">
              Semua harga <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </aside>
      </section>

      {/* Tiga kolom: pasar, anomali, cakupan */}
      <section className="container-page grid gap-4 py-2 md:grid-cols-3">
        <div className="ios-card p-5">
          <div className="flex items-baseline justify-between border-b border-line pb-2">
            <p className="label-xs text-accent">Harga per pasar</p>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">{spotlight?.name}</span>
          </div>
          <ul>
            {markets.map((market) => (
              <li key={market.market_id} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-medium">{market.market_name}</p>
                  <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-muted">{market.region_name}</p>
                </div>
                <p className="tnum shrink-0 text-[11.5px]">{formatIDR(market.price)}</p>
              </li>
            ))}
          </ul>
          {spotlight && (
            <Link href={`/compare?commodity=${spotlight.slug}`} className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:text-accent-strong">
              Bandingkan semua pasar <ArrowUpRight className="h-3 w-3" />
            </Link>
          )}
        </div>

        <div className="ios-card p-5">
          <div className="flex items-baseline justify-between border-b border-line pb-2">
            <p className="label-xs text-accent">Anomali harian</p>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">|z| ≥ 2</span>
          </div>
          <ul>
            {highlighted.anomalies.slice(0, 3).map((item) => (
              <li key={`${item.commodity_id}-${item.date}`} className="border-b border-line py-2.5 last:border-b-0">
                <div className="flex items-baseline justify-between gap-3">
                  <Link href={`/prices/${item.slug}`} className="truncate text-[11.5px] font-medium hover:text-accent">
                    {item.commodity_name}
                  </Link>
                  <Change value={item.change_pct} className="shrink-0 text-[11.5px]" />
                </div>
                <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.04em] text-muted">
                  {formatDate(item.date)} · z {item.z_score.toFixed(2)} · {formatIDR(item.price)}
                </p>
              </li>
            ))}
            {highlighted.anomalies.length === 0 && (
              <li className="py-2.5 text-[11.5px] text-muted">Tidak ada anomali di atas ambang.</li>
            )}
          </ul>
          <Link href="/intelligence" className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:text-accent-strong">
            Baca analisis <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="ios-card p-5">
          <div className="flex items-baseline justify-between border-b border-line pb-2">
            <p className="label-xs text-accent">Cakupan data</p>
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">per hari ini</span>
          </div>
          <dl className="divide-y divide-line">
            {[
              ["Observasi", formatNumber(summary.observation_count)],
              ["Sumber aktif", formatNumber(summary.source_count)],
              ["Observasi hari ini", formatNumber(summary.today_count)],
              ["Observasi terbaru", formatDate(summary.latest_date)],
            ].map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-3 py-2.5">
                <dt className="text-[11.5px] text-muted">{label}</dt>
                <dd className="tnum text-[11.5px] font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 font-mono text-[11px] uppercase leading-relaxed tracking-[0.04em] text-muted">
            Dataset contoh terstruktur, bukan kutipan resmi.
          </p>
        </div>
      </section>

      {/* Indeks modul */}
      <section className="container-page py-12 md:py-16">
        <SectionHead
          label="Isi platform"
          title="Enam alat, satu dataset."
          note="Setiap modul membaca tabel observasi yang sama: sumber, tanggal, dan status verifikasi melekat pada barisnya."
        />
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {modules.map((module) => (
            <Link
              key={module.index}
              href={module.href}
              className="group ios-card flex items-start gap-4 p-4 transition-[box-shadow,border-color] hover:border-line-strong hover:shadow-md"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-soft text-[11.5px] font-semibold text-accent">
                {module.index}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold group-hover:text-accent">{module.title}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted transition-colors group-hover:text-accent" />
                </span>
                <span className="mt-1 block text-[12.5px] leading-relaxed text-muted">{module.description}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Metode */}
      <section className="container-page py-10 md:py-12">
        <div className="ios-card p-5 md:p-7">
          <SectionHead
            label="Metode"
            title="Dari sumber mentah ke baris yang bisa diperiksa."
            note="Tidak ada angka tanpa jejak. Semua agregasi dihitung di backend dari observasi terverifikasi."
          />
          <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-5">
            {pipeline.map((step, index) => (
              <div key={step.title} className="rounded-2xl bg-canvas/70 px-4 py-5">
                <div className="flex items-center justify-between">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-primary-soft text-[11px] font-semibold text-accent">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="h-px w-6 bg-line-strong" />
                </div>
                <h3 className="mt-4 text-[13.5px] font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{step.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Asisten: lembar hasil, bukan balon chat */}
      <section className="container-page grid gap-6 py-10 md:py-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="label-xs text-accent">Asisten pasar</p>
          <h2 className="display mt-3 max-w-sm text-[clamp(24px,3vw,32px)]">
            Tanya dengan bahasa sehari-hari.
          </h2>
          <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted">
            Pertanyaan dipetakan ke kueri database. Perhitungan dilakukan server; jawaban membawa
            sumber, periode, dan batasan yang bisa diperiksa.
          </p>
          <div className="ios-group mt-5 divide-y divide-line">
            {[
              "Pasar mana yang harga cabainya tertinggi?",
              "Bagaimana tren beras premium 30 hari terakhir?",
              "Bandingkan telur ayam di Jakarta dan Surabaya.",
            ].map((question) => (
              <Link
                key={question}
                href={`/assistant?q=${encodeURIComponent(question)}`}
                className="group flex items-center justify-between gap-4 px-4 py-3 text-[12.5px] transition-colors hover:bg-canvas/60 hover:text-accent"
              >
                <span>{question}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 text-muted transition-colors group-hover:text-accent" />
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="ios-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-muted">
                Kueri / harga cabai rawit 30 hari
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-accent">Terverifikasi</span>
            </div>
            <div className="p-4 md:p-5">
              <p className="max-w-xl text-[13.5px] leading-relaxed">
                {spotlight ? (
                  <>
                    Rata-rata {spotlight.name.toLowerCase()} di {spotlight.market_count} pasar adalah{" "}
                    <strong className="font-medium">{formatIDR(spotlight.latest_avg)}</strong> per {spotlight.unit_symbol},{" "}
                    {change !== null ? (
                      <>
                        {change >= 0 ? "naik" : "turun"} {Math.abs(change).toFixed(1).replace(".", ",")}% dalam tujuh hari.
                      </>
                    ) : (
                      "tanpa perbandingan tujuh hari."
                    )}
                  </>
                ) : (
                  "Data belum tersedia."
                )}
              </p>
              <dl className="mt-4 divide-y divide-line border-y border-line">
                {[
                  ["Rata-rata nasional", spotlight ? formatIDR(spotlight.latest_avg) : "—"],
                  ["Rentang antarpasar", spotlight && spotlight.latest_min !== null && spotlight.latest_max !== null ? `${formatIDR(spotlight.latest_min)}–${formatIDR(spotlight.latest_max)}` : "—"],
                  ["Jumlah pasar", spotlight ? `${spotlight.market_count}` : "—"],
                  ["Periode", spotlight ? formatDate(spotlight.last_observed_at?.slice(0, 10)) : "—"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 py-2">
                    <dt className="font-mono text-[11px] uppercase tracking-[0.05em] text-muted">{label}</dt>
                    <dd className="tnum text-[11.5px] font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 font-mono text-[11px] uppercase leading-relaxed tracking-[0.04em] text-muted">
                Sumber: {spotlight?.source_names ?? "Panel Harga Pangan · PIHPS"}. Estimasi bukan
                kepastian; baca batasan model di halaman intelijen.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Penutup ringkas */}
      <section className="container-page pb-4 pt-2">
        <div className="flex flex-wrap items-end justify-between gap-6 rounded-3xl bg-band px-6 py-10 text-ivory md:px-10">
          <div>
            <p className="label-xs text-lime">Mulai</p>
            <h2 className="display mt-3 max-w-xl text-[clamp(26px,3.4vw,40px)] text-ivory">
              Buka datanya. Periksa sumbernya.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/prices"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-lime px-5 text-[13.5px] font-semibold text-ink transition-[filter] hover:brightness-95"
            >
              Jelajahi harga <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {!readOnly && (
              <Link
                href="/register"
                className="inline-flex h-11 items-center rounded-full border border-ivory/25 px-5 text-[13.5px] font-semibold text-ivory transition-colors hover:bg-ivory/10"
              >
                Buat akun
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="container-page pb-10">
        <DemoNotice />
        <p className="mt-4 max-w-4xl font-mono text-[11px] uppercase leading-relaxed tracking-[0.04em] text-muted">
          {summary.commodity_count} komoditas · {formatNumber(summary.observation_count)} observasi contoh ·{" "}
          {summary.market_count} pasar pilot · {summary.source_count} sumber. Seluruh angka dapat
          ditelusuri ke tabel observasi dengan sumber, tanggal, dan status verifikasi. Tidak ada klaim
          akurasi prediksi.
        </p>
      </div>
    </>
  );
}
