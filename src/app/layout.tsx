import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "MERCATO — Intelijen Pasar Lokal",
    template: "%s · MERCATO",
  },
  description:
    "Platform intelijen pasar lokal untuk memahami harga komoditas Indonesia: perbandingan antarwilayah, histori harga, tren, dan analisis berbasis data.",
  applicationName: "MERCATO",
  keywords: ["harga pangan", "market intelligence", "komoditas", "Indonesia", "harga pasar"],
  openGraph: {
    title: "MERCATO — Intelijen Pasar Lokal",
    description:
      "Membantu petani, pedagang, UMKM, dan masyarakat memahami dinamika harga komoditas lokal.",
    locale: "id_ID",
    type: "website",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3f0" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-screen">
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var k='mercato-theme',s=localStorage.getItem(k),m=window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',s==='dark'||(!s&&m));}catch(e){}})();",
          }}
        />
        {children}
      </body>
    </html>
  );
}
