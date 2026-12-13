import Link from "next/link";
import { Logo } from "@/components/ui/logo";

const columns = [
  {
    title: "Platform",
    links: [
      { href: "/overview", label: "Ikhtisar Pasar" },
      { href: "/prices", label: "Eksplorasi Harga" },
      { href: "/compare", label: "Perbandingan Pasar" },
      { href: "/intelligence", label: "Intelijen Pasar" },
    ],
  },
  {
    title: "Partisipasi",
    links: [
      { href: "/assistant", label: "Asisten Pasar" },
      { href: "/community", label: "Lapor Harga" },
      { href: "/register", label: "Buat Akun" },
      { href: "/login", label: "Masuk" },
    ],
  },
  {
    title: "Data",
    links: [
      { href: "/prices", label: "Metodologi" },
      { href: "/intelligence", label: "Model & Batasan" },
      { href: "/api-docs", label: "Developer API" },
      { href: "/privacy", label: "Privasi" },
      { href: "/terms", label: "Syarat" },
      { href: "/admin", label: "Admin" },
    ],
  },
];

export function SiteFooter({ isStaff = false, readOnly = false }: { isStaff?: boolean; readOnly?: boolean }) {
  return (
    <footer className="mt-16 rounded-t-[2rem] bg-band text-ivory">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo dark />
            <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-ivory/55">
              Platform intelijen pasar lokal. Mengubah data pasar lokal menjadi keputusan yang
              lebih terukur.
            </p>
            <p className="mt-6 text-[11px] uppercase tracking-[0.16em] text-ivory/35">
              Intelijen pasar lokal · Indonesia · IDR
            </p>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory/40">
                {column.title}
              </p>
              <ul className="space-y-2.5">
                {column.links
                  .filter(
                    (link) =>
                      (link.href !== "/admin" || isStaff) &&
                      (!readOnly || (link.href !== "/login" && link.href !== "/register")),
                  )
                  .map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="text-[13px] text-ivory/70 transition-colors hover:text-lime"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t border-ivory/10 pt-6">
          <p className="max-w-3xl text-[11px] leading-relaxed text-ivory/40">
            MERCATO versi ini adalah demonstrasi produk. Data yang ditampilkan merupakan dataset
            contoh terstruktur dan tidak boleh digunakan sebagai acuan harga resmi. Platform tidak
            melakukan transaksi jual beli. Setiap observasi harga mencantumkan sumber, tanggal, dan
            status verifikasi.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-ivory/35">
            <span>© 2026 MERCATO. Seluruh hak atas merek dan desain.</span>
            <span>
              {readOnly ? "Mode demo read-only · data contoh" : "Dibangun untuk pasar Indonesia · IDR · Asia/Jakarta"}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
