# MERCATO — Local Market Intelligence Platform

MERCATO adalah platform intelijen pasar lokal untuk memahami harga komoditas Indonesia: perbandingan antarwilayah, histori harga, tren, anomali, estimasi baseline, laporan komunitas, dan asisten pasar yang dapat ditelusuri sumbernya.

Versi ini adalah **MVP yang berjalan end-to-end** dengan database lokal, data contoh terstruktur, autentikasi, panel admin, moderasi, dan impor CSV. Seluruh fitur dapat dijalankan tanpa akun layanan eksternal.

> **Transparansi data:** dataset pada demo ini adalah **seed data contoh**, bukan kutipan harga resmi terkini. Setiap baris tetap memiliki sumber, tanggal observasi, status verifikasi, dan penanda kesegaran agar perilaku produk dapat dinilai secara jujur.

---

## 1. Menjalankan aplikasi

**Prasyarat:** Node.js **22.13+** (diuji pada Node 26). Database memakai modul bawaan `node:sqlite`, sehingga tidak perlu Docker, Postgres, atau service eksternal.

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Database `data/mercato.db` dibuat otomatis pada request pertama, lengkap dengan schema dan seed (≈49.000 observasi, 120 hari, 28 komoditas, 16 pasar, 8 provinsi).

Perintah lain:

```bash
npm run typecheck   # TypeScript strict
npm run build       # production build
npm run start       # jalankan hasil build
npm run db:reset    # hapus tabel; hentikan dev server lalu restart untuk seed ulang
npm run smoke       # E2E smoke test (butuh dev server berjalan + Chrome/Edge terpasang)
```

> `npm run smoke` membuat data uji (watchlist, laporan komunitas, perubahan harga, dan impor CSV). Setelah pengujian, jalankan `npm run db:reset` lalu restart server untuk kembali ke dataset bersih.

### Akun demo

| Peran | Email | Kata sandi | Akses |
|---|---|---|---|
| Admin | `admin@mercato.id` | `Mercato123!` | Panel admin penuh |
| User | `demo@mercato.id` | `Mercato123!` | Watchlist, laporan, riwayat asisten |
| Moderator | `moderator@mercato.id` | `Mercato123!` | Pusat moderasi |

Gunakan tombol **“Gunakan akun demo”** pada halaman masuk. Akun ini hanya untuk demonstrasi.

> Akun demo hanya di-seed saat development, atau di produksi bila `MERCATO_SEED_DEMO=true` diisi sengaja. Untuk produksi normal, isi `MERCATO_ADMIN_EMAIL` dan `MERCATO_ADMIN_PASSWORD` (lihat `.env.example`) agar admin pertama dibuat tanpa sandi publik. Pada database yang sudah terisi, ganti sandi akun demo/admin lama secara manual.

---

## 2. Fitur yang tersedia

### Publik
- **Landing page** bergaya editorial/data-intelligence, ringkasan pasar, sorotan pergerakan, dan penjelasan metodologi.
- **Market Overview** — ringkasan 28 komoditas, sorotan naik/turun/stabil, anomali, grafik filter komoditas + periode (7H–1T), sebaran wilayah, dan observasi terbaru.
- **Price Explorer** — pencarian, filter kategori & wilayah, sorting harga/perubahan/jumlah pasar, serta rentang harga antarpasar.
- **Commodity Detail** — histori harga 7 hari–1 tahun, statistik (rata-rata, min, max, volatilitas), interpretasi tren, harga per pasar dengan sumber & kesegaran, watchlist per pasar, dan atribusi sumber.
- **Market Comparison** — bar chart sebaran harga, tabel selisih vs median/terendah, multi-line historis enam pasar ekstrem, dan catatan tanggal observasi.
- **Market Intelligence** — deteksi tren 30/90 hari, anomali z-score, kesenjangan regional, estimasi 7 hari dengan pita 95%, tingkat keyakinan, dan batasan model eksplisit.
- **AI Market Assistant** — pertanyaan bahasa alami yang dipetakan ke tool backend, dihitung dari database, dengan sitasi sumber, keterbatasan, dan riwayat percakapan (untuk pengguna masuk).
- **Community Reporting** — formulir laporan tervalidasi, deteksi duplikat, penandaan harga menyimpang (>35%), antrean moderasi, status laporan, serta leaderboard kontributor.
- **Peringatan harga** — ambang harga (≥/≤ atau perubahan 7 hari) per komoditas/pasar, evaluasi otomatis, notifikasi in-app, dan batas 20 peringatan per akun.
- **Developer API** — endpoint REST read-only v1 di `/api/v1` dengan API key opsional, rate limit, dan dokumentasi publik di `/api-docs`.
- **Mode gelap** — tema terang “kertas pasir” dan tema gelap hangat, dapat dialihkan dari header dan disimpan di perangkat.
- **Auth & akun** — register, login, logout, dashboard watchlist, notifikasi in-app, status laporan, dan profil.

### Admin
- **Ringkasan operasional** — volume data, kesegaran, status sumber, antrean moderasi, audit log.
- **Data Harga** — filter komoditas/pasar/sumber/rentang tanggal, pagination, edit harga + alasan, hapus dengan audit trail.
- **Impor CSV** — file atau paste, validasi per baris, deduplikasi, laporan baris ditolak, log impor.
- **Komoditas / Pasar / Sumber** — master data, aktivasi/arsip, metadata sumber & ketentuan.
- **Moderasi** — setujui/tolak laporan dengan alasan, notifikasi kontributor, publikasi ke dataset.
- **Pengguna** — matriks role, perubahan role dengan proteksi akun sendiri.
- **Pipeline** — status sumber, distribusi freshness, volume 14 hari, dan jejak impor.
- **API keys & audit** — pembuatan/pencabutan key developer dan audit trail perubahan data.

---

## 3. Arsitektur

```
Next.js 15 App Router (React 19, TypeScript)
├── Server Components ........... query langsung, tanpa API per halaman
├── Server Actions .............. mutasi tervalidasi + revalidatePath
├── Route handlers .............. icon/SEO, REST read-only /api/v1, cron refresh
├── SQLite (node:sqlite) ........ schema, seed otomatis, WAL, FK, index
└── Recharts (client) ........... grafik area, bar, multi-line, forecast band
```

Struktur utama:

```
src/
  app/
    (site)/            halaman publik + akun (layout header/ticker/footer)
    admin/             panel admin (guard role di layout)
    globals.css        design tokens & utility
  components/
    charts/            PriceChart, ComparisonBarChart, MarketLineChart, ForecastChart
    ui/                button, badge, field, freshness, filter-select, sparkline, dll.
    site/              header, ticker, footer
    admin/             shell, form master data, form observasi, impor CSV
    assistant/         console + answer view
    community/         formulir kontribusi
  lib/
    db.ts schema.ts seed.ts seed-data.ts
    queries.ts         seluruh query baca + agregasi snapshot
    analytics.ts       tren, forecast, intelligence
    assistant.ts       intent → retrieval → perhitungan → jawaban + sitasi
    actions/           auth, user, admin, import, assistant (server actions)
    auth.ts            session cookie HttpOnly + scrypt
    csv.ts             parser CSV + normalisasi header/nilai
```

### Keputusan teknis
- **SQLite lokal** dipilih agar MVP benar-benar runnable tanpa provisioning. Query ditulis eksplisit dan mudah dipindahkan ke PostgreSQL/Supabase.
- **Perhitungan di backend**: harga, perubahan, statistik, anomali, dan estimasi tidak pernah diserahkan ke model bahasa.
- **Snapshot per pasar**: “harga terbaru” selalu mengambil observasi terakhir tiap pasar, bukan rata-rata seluruh baris historis. Perubahan 7 hari membandingkan observasi terdekat 7 hari sebelumnya di pasar yang sama.
- **Freshness dihitung dari `observation_date`**: hari ini/≤1 hari = fresh, 2–7 = recent, >7 = stale. Data lama tidak ditampilkan sebagai harga hari ini.
- **Semua nilai uang** disimpan sebagai integer rupiah; waktu disimpan UTC dan ditampilkan Asia/Jakarta.

---

## 4. Data & seed

- 9 kategori, 5 satuan, 8 provinsi pilot, 16 pasar, 4 sumber data.
- 28 komoditas dengan harga dasar, volatilitas, tren, dan shock sintetis per komoditas.
- 120 hari observasi per komoditas–pasar dengan variasi regional, pola mingguan, random walk mean-reverting, hari kosong, dan anomali langka.
- Sumber: Panel Harga Pangan (resmi, disimulasikan), PIHPS Bank Indonesia (resmi, disimulasikan), Kontribusi Komunitas (terverifikasi), Input Manual Admin.

Status yang dipakai: `verification_status` (`pending`, `verified`, `flagged`, `rejected`) dan `freshness_status` (`fresh`, `recent`, `stale`). Dataset publik hanya menampilkan observasi `verified`.

### Format impor CSV

```csv
commodity,market,price,unit,date,source,reference
beras-premium,pasar-induk-kramat-jati,15800,kg,2026-01-15,Panel Harga Pangan — Badan Pangan Nasional,Import contoh
cabai-rawit-merah,pasar-johar,58200,kg,2026-01-15,PIHPS — Bank Indonesia,Import contoh
```

- Header dapat memakai bahasa Indonesia (`komoditas,pasar,harga,satuan,tanggal,sumber,referensi`).
- Pemisah koma atau titik koma; harga `15.400`/`15,400`/`15400` diterima.
- Komoditas/pasar dicocokkan berdasarkan slug **atau** nama.
- Satuan wajib sama dengan satuan default komoditas.
- Duplikat = kombinasi `commodity + market + date + source`; baris duplikat dilewati.
- Maksimal 5.000 baris dan 4 MB per impor.

---

## 5. Asisten pasar (bukan chatbot bebas)

Alur: **pertanyaan → deteksi intent/komoditas/lokasi/periode → query tool backend → perhitungan statistik → jawaban terstruktur + sumber + batasan**.

Yang dijamin:
- tidak mengarang harga atau sumber;
- menyatakan bila komoditas/lokasi/periode tidak tersedia;
- menyertakan sumber dan tanggal observasi;
- menghitung rata-rata, perubahan, volatilitas, anomali, dan estimasi di server;
- menyimpan riwayat hanya untuk pengguna yang masuk.

Model generatif (Gemini) **belum diaktifkan**. Implementasi saat ini sengaja deterministik agar batasan “no fabricated prices” dapat diaudit. Untuk produksi, LLM dapat ditambahkan hanya sebagai penyusun narasi dari fakta terstruktur, bukan sebagai penghitung.

---

## 6. Keamanan & RBAC

- Kata sandi di-hash `scrypt` dengan salt acak; sesi disimpan sebagai hash token dengan masa berlaku 30 hari.
- Cookie `HttpOnly`, `SameSite=Lax`, `Secure` di produksi.
- Otorisasi diperiksa di server (`requireUser`, `requireModerator`, `requireAdmin`) dan diulang pada setiap server action.
- Validasi input memakai Zod; query memakai prepared statement (tidak ada string SQL dari input pengguna).
- Audit log mencatat perubahan harga, moderasi, role, impor, dan registrasi.
- Rate limiting login sederhana berbasis proses (ganti Redis untuk produksi).
- API key otomatis wajib di produksi; set `MERCATO_REQUIRE_API_KEY=false` secara eksplisit bila API memang publik.
- Di produksi, aplikasi menolak start bila `NEXT_PUBLIC_SITE_URL` kosong. Untuk URL publik non-localhost, HTTPS, `TRUST_PROXY`, dan `MERCATO_REQUIRE_API_KEY` juga wajib diisi eksplisit.
- IP klien hanya dibaca dari `X-Forwarded-For` bila `TRUST_PROXY=true`; aktifkan hanya di belakang proxy tepercaya yang menimpa header tersebut.
- Redirect setelah login hanya menerima path same-origin; input seperti `//host` atau `/\host` jatuh ke halaman default.
- Laporan komunitas tidak pernah masuk dataset publik sebelum disetujui moderator.

Catatan: ini bukan hardening produksi penuh. Sebelum deploy publik, tambahkan CSRF review, rate limiting terdistribusi, observability, backup, dan secrets manager.

---

## 7. Batasan versi ini (disengaja)

| Area | Status | Catatan |
|---|---|---|
| Sumber eksternal (Panel Harga/PIHPS) | Belum terhubung | Connector modular + kepatuhan ketentuan perlu verifikasi akses |
| Supabase Auth/Postgres/Storage | Tidak dipakai | Diganti SQLite + session cookie agar demo mandiri |
| Unggah foto bukti | Belum | Form menerima URL bukti; validasi file + storage menyusul |
| Email / push notification | Belum | In-app notification sudah aktif |
| Price alerts berbasis ambang | ✅ In-app | Evaluasi otomatis + notifikasi in-app; email/push belum |
| Developer API publik | ✅ Read-only v1 | `/api/v1` + API key opsional + rate limit; belum ada endpoint tulis |
| Forecast akurasi produksi | Baseline eksperimental | Wajib backtesting & evaluasi sebelum klaim |
| Marketplace/pembayaran | Tidak termasuk | Sesuai batasan MVP PRD |

---

## 8. Pemetaan ke roadmap PRD

- **Phase 0–1** — schema, struktur modular, auth, RBAC, design system. ✅
- **Phase 2** — master data, input harga, validasi, deduplikasi, CSV, atribusi. ✅
- **Phase 3** — overview, explorer, detail, histori, comparison, chart, freshness. ✅
- **Phase 4** — pipeline monitoring & impor; connector eksternal belum. ◐
- **Phase 5** — asisten tool-based + riwayat + sitasi. ✅ (Gemini opsional)
- **Phase 6** — community reporting, moderasi, trust indikator, notifikasi. ✅
- **Phase 7** — anomali & forecast baseline + tampilan ketidakpastian; heatmap dan alert email belum. ◐

---

## 9. Deploy (Docker, Railway, Render)

Build ini memakai SQLite dan menyimpan bukti laporan di disk. Deploy sebagai **satu proses Node dengan volume persisten**. Vercel/serverless tanpa disk tulis tidak didukung untuk aplikasi penuh.

### Demo read-only di Vercel (portofolio)

Di Vercel, mode read-only aktif **otomatis** (mendeteksi env `VERCEL`). Repo menyertakan `data/demo.db` (snapshot dataset contoh), jadi tidak perlu volume atau env tambahan.

| Variabel | Nilai |
|---|---|
| `MERCATO_READ_ONLY` | otomatis `true` di Vercel; bisa dipaksa `false` bila perlu |
| `NEXT_PUBLIC_SITE_URL` | opsional; fallback otomatis ke domain Vercel |
| `DATABASE_PATH` | opsional; default `data/demo.db` |

`TRUST_PROXY` dan `MERCATO_REQUIRE_API_KEY` tidak diperlukan di mode read-only (tidak ada rate limit atau key). Database demo selalu ikut di-trace ke function. Di host lain, set `MERCATO_READ_ONLY=true` untuk mengaktifkan mode ini.

Yang aktif: beranda, ikhtisar, harga, detail, bandingkan, intelijen, asisten, dan API baca.
Yang nonaktif: login, register, laporan komunitas, admin, alert, dan impor.

Di Vercel: import repo dan pilih Node 22.x; tidak ada env wajib. Health check: `/api/health`. Snapshot data tidak bertambah; banner tanggal akan menandai data sebagai histori.

```bash
docker build -t mercato .
docker run -p 3000:3000 -v mercato-data:/app/data --env-file .env.production mercato
```

Environment minimum:

| Variabel | Nilai |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | URL publik HTTPS |
| `MERCATO_ADMIN_EMAIL` | email admin pertama |
| `MERCATO_ADMIN_PASSWORD` | sandi kuat (8+ karakter, huruf + angka) |
| `TRUST_PROXY` | `true` (Railway/Render berada di belakang proxy) |
| `MERCATO_REQUIRE_API_KEY` | `true` (atau `false` bila API memang publik) |
| `DATABASE_PATH` | `/app/data/mercato.db` |
| `CRON_SECRET` | opsional, untuk `/api/cron/refresh` |

- **Railway:** New Project → Deploy from GitHub → tambahkan Volume dengan mount `/app/data` → isi env di atas. `railway.json` mewajibkan volume tersebut dan memakai health check `/api/health`.
- **Render:** New → Blueprint → repo ini (`render.yaml`) → isi secret. Disk 1 GB terpasang di `/app/data`; disk memerlukan plan berbayar.
- **Health check:** `/api/health`.
- Database dibuat dan di-seed pada request pertama. Untuk demo publik dengan akun contoh, set `MERCATO_SEED_DEMO=true`; untuk produksi normal biarkan `false`.

---

## 10. Langkah produksi yang disarankan

1. Pindahkan schema ke PostgreSQL/Supabase + RLS, pertahankan constraint unik & index.
2. Verifikasi akses resmi Panel Harga Pangan/PIHPS, bangun connector dengan retry + logging.
3. Tambahkan Supabase Storage untuk bukti laporan (validasi tipe/ukuran, signed URL).
4. Aktifkan scheduler (cron/queue) dan monitoring kegagalan ingestion.
5. Tambahkan price alerts, email transaksional, dan API key developer.
6. Backtest model forecast per komoditas; tampilkan akurasi historis sebelum rilis.
7. Hardening: rate limiting terdistribusi, CSRF, observability, backup, secrets manager.
8. Uji kegunaan dengan petani/pedagang/UMKM sebelum memperluas cakupan wilayah.

---

## 11. Lisensi & atribusi

Kode demo ini dibuat untuk perencanaan produk MERCATO. Data contoh tidak boleh dipublikasikan sebagai data resmi. Nama sumber (Panel Harga Pangan, PIHPS Bank Indonesia) digunakan untuk menggambarkan arsitektur integrasi, bukan klaim kemitraan atau ketersediaan API.
