import { PageHeader } from "@/components/ui/page-header";
import { DemoNotice } from "@/components/demo-notice";

export const dynamic = "force-static";

export const metadata = { title: "Syarat Penggunaan" };

const sections = [
  {
    title: "Sifat layanan",
    body: [
      "MERCATO adalah platform informasi dan analisis harga pasar. MERCATO bukan marketplace, tidak memproses transaksi, dan tidak menjamin ketersediaan barang.",
      "Versi ini menggunakan dataset contoh terstruktur. Harga tidak boleh dianggap sebagai kutipan resmi terkini atau dasar tunggal pengambilan keputusan bisnis.",
    ],
  },
  {
    title: "Penggunaan yang diizinkan",
    body: [
      "Anda dapat melihat data publik, membuat akun, memantau harga, dan mengirim laporan sesuai ketentuan.",
      "Anda tidak boleh mencoba mengakses data internal, melewati pembatasan akses, mengirim data palsu secara sistematis, atau membebani layanan secara berlebihan.",
    ],
  },
  {
    title: "Kontribusi komunitas",
    body: [
      "Laporan harus berdasarkan pengamatan harga yang benar-benar Anda lakukan, dengan komoditas, pasar, tanggal, dan satuan yang jelas.",
      "Laporan dapat ditolak jika tidak lengkap, duplikat, tidak wajar, atau tidak didukung bukti yang memadai. Keputusan moderasi dicatat pada audit log.",
      "Dengan mengirim laporan, Anda memberi MERCATO izin menampilkan data harga tersebut tanpa menampilkan informasi pribadi yang tidak diperlukan.",
    ],
  },
  {
    title: "Analitik dan estimasi",
    body: [
      "Tren, anomali, dan estimasi dihitung dengan metode statistik yang dijelaskan pada halaman terkait. Estimasi memiliki ketidakpastian dan bukan jaminan harga di masa depan.",
      "MERCATO tidak memberikan nasihat investasi, perdagangan, atau rekomendasi jual/beli.",
    ],
  },
  {
    title: "API dan atribusi",
    body: [
      "API disediakan untuk akses baca dengan batas permintaan. Anda wajib mencantumkan atribusi sumber dan tidak boleh mengklaim data sebagai milik Anda sendiri.",
      "Akses dapat dibatasi atau dicabut jika ditemukan penyalahgunaan.",
    ],
  },
  {
    title: "Perubahan layanan",
    body: [
      "Fitur, cakupan data, dan ketentuan dapat berubah selama fase pengembangan. Perubahan material akan diumumkan melalui platform.",
    ],
  },
];

export default function TermsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Syarat penggunaan."
        description="Ketentuan dasar penggunaan data, akun, kontribusi komunitas, dan API MERCATO."
        meta={<span>Terakhir diperbarui: 12 Desember 2026</span>}
      />
      <div className="container-page grid gap-8 py-10 lg:grid-cols-12">
        <article className="space-y-8 lg:col-span-8">
          {sections.map((section, index) => (
            <section key={section.title}>
              <div className="flex items-baseline gap-3 border-b border-line pb-2">
                <span className="tnum text-[11px] text-accent">{String(index + 1).padStart(2, "0")}</span>
                <h2 className="text-[19px] font-semibold tracking-tight">{section.title}</h2>
              </div>
              <div className="mt-3 space-y-2.5">
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-[12.5px] leading-relaxed text-muted">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </article>
        <aside className="space-y-4 lg:col-span-4">
          <DemoNotice />
          <div className="border border-line bg-surface p-5 text-[11.5px] leading-relaxed text-muted">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Batasan tanggung jawab</p>
            Data disediakan “sebagaimana adanya” untuk tujuan informasi. MERCATO tidak bertanggung
            jawab atas kerugian yang timbul dari penggunaan data tanpa verifikasi sumber dan konteks
            pasar yang memadai.
          </div>
        </aside>
      </div>
    </>
  );
}
