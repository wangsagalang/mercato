import { PageHeader } from "@/components/ui/page-header";
import { DemoNotice } from "@/components/demo-notice";

export const dynamic = "force-static";

export const metadata = { title: "Kebijakan Privasi" };

const sections = [
  {
    title: "Data yang kami simpan",
    body: [
      "Nama, alamat email, dan hash kata sandi (scrypt) untuk autentikasi. Kami tidak menyimpan kata sandi dalam bentuk teks biasa.",
      "Watchlist, peringatan harga, laporan komunitas, serta riwayat percakapan asisten pasar yang Anda buat.",
      "Metadata teknis terbatas (waktu sesi, audit tindakan administratif) untuk keamanan dan akuntabilitas.",
    ],
  },
  {
    title: "Data yang tidak kami tampilkan publik",
    body: [
      "Email kontributor tidak ditampilkan pada laporan publik. Nama kontributor dapat muncul pada ringkasan kontribusi, tetapi bukan sebagai syarat data diterima.",
      "File bukti laporan hanya dapat diakses oleh moderator dan admin melalui endpoint privat.",
      "Data harga yang dipublikasikan tidak memuat identitas individu.",
    ],
  },
  {
    title: "Penggunaan AI",
    body: [
      "Asisten pasar pada versi ini bekerja dengan pencarian dan perhitungan di backend. Kami tidak mengirim data pribadi ke penyedia model bahasa eksternal.",
      "Jika integrasi model generatif diaktifkan di masa depan, hanya fakta pasar yang relevan yang akan dikirim — bukan email, kata sandi, atau identitas pribadi.",
    ],
  },
  {
    title: "Cookie & sesi",
    body: [
      "Kami menggunakan satu cookie sesi HttpOnly untuk menjaga status masuk. Cookie ini tidak digunakan untuk iklan atau pelacakan lintas situs.",
      "Sesi berlaku 30 hari dan dapat dicabut dari halaman pengaturan akun atau oleh administrator.",
    ],
  },
  {
    title: "Retensi & hak Anda",
    body: [
      "Data akun dan kontribusi disimpan selama akun aktif atau selama diperlukan untuk audit kualitas data.",
      "Anda dapat memperbarui nama, mengganti kata sandi, dan mengeluarkan sesi lain dari halaman pengaturan. Permintaan penghapusan akun dapat diajukan kepada administrator platform.",
      "Versi demonstrasi ini tidak menyediakan verifikasi email atau pemulihan kata sandi otomatis karena belum terhubung ke penyedia email.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Kebijakan privasi."
        description="Ringkasan bagaimana MERCATO mengumpulkan, menggunakan, dan membatasi akses terhadap data pada versi demonstrasi ini."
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
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Catatan</p>
            Dokumen ini adalah ringkasan untuk demo produk, bukan nasihat hukum. Sebelum peluncuran
            publik, kebijakan harus ditinjau sesuai UU PDP dan ketentuan lain yang berlaku.
          </div>
        </aside>
      </div>
    </>
  );
}
