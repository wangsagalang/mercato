export interface CategorySeed {
  name: string;
  slug: string;
  description: string;
}

export const CATEGORIES: CategorySeed[] = [
  { name: "Beras & Serealia", slug: "beras-serealia", description: "Beras, jagung, dan biji-bijian pokok." },
  { name: "Sayuran", slug: "sayuran", description: "Sayuran daun, buah, dan umbi." },
  { name: "Buah-buahan", slug: "buah-buahan", description: "Buah segar lokal dan impor." },
  { name: "Daging", slug: "daging", description: "Daging sapi, ayam, dan unggas." },
  { name: "Ikan & Hasil Laut", slug: "ikan-hasil-laut", description: "Ikan segar dan hasil laut." },
  { name: "Telur & Susu", slug: "telur-susu", description: "Telur, susu, dan produk olahan." },
  { name: "Minyak & Bahan Pangan", slug: "minyak-bahan-pangan", description: "Minyak goreng, gula, tepung, dan bahan pokok lain." },
  { name: "Bumbu & Rempah", slug: "bumbu-rempah", description: "Bumbu dapur dan rempah Nusantara." },
  { name: "Komoditas Perkebunan", slug: "komoditas-perkebunan", description: "Kopi, kakao, dan komoditas perkebunan." },
];

export const UNITS = [
  { name: "Kilogram", symbol: "kg", description: "Satuan berat metrik.", conversion_group: "mass" },
  { name: "Gram", symbol: "g", description: "1/1000 kilogram.", conversion_group: "mass" },
  { name: "Liter", symbol: "L", description: "Satuan volume metrik.", conversion_group: "volume" },
  { name: "Unit", symbol: "pcs", description: "Satuan per buah atau kemasan.", conversion_group: "count" },
  { name: "Ikat", symbol: "ikat", description: "Satuan ikatan untuk sayuran daun.", conversion_group: "bundle" },
];

export const REGIONS = [
  { name: "DKI Jakarta", slug: "dki-jakarta", province_code: "31", latitude: -6.2088, longitude: 106.8456, multiplier: 1.08 },
  { name: "Jawa Barat", slug: "jawa-barat", province_code: "32", latitude: -6.9175, longitude: 107.6191, multiplier: 1.0 },
  { name: "Jawa Tengah", slug: "jawa-tengah", province_code: "33", latitude: -6.9932, longitude: 110.4203, multiplier: 0.97 },
  { name: "Jawa Timur", slug: "jawa-timur", province_code: "35", latitude: -7.2575, longitude: 112.7521, multiplier: 0.98 },
  { name: "Sumatera Utara", slug: "sumatera-utara", province_code: "12", latitude: 3.5952, longitude: 98.6722, multiplier: 1.03 },
  { name: "Sulawesi Selatan", slug: "sulawesi-selatan", province_code: "73", latitude: -5.1477, longitude: 119.4327, multiplier: 1.01 },
  { name: "Bali", slug: "bali", province_code: "51", latitude: -8.65, longitude: 115.2167, multiplier: 1.05 },
  { name: "Kalimantan Timur", slug: "kalimantan-timur", province_code: "64", latitude: -0.5022, longitude: 117.1536, multiplier: 1.1 },
];

export const MARKETS = [
  { name: "Pasar Induk Kramat Jati", slug: "pasar-induk-kramat-jati", region: "dki-jakarta", city: "Jakarta Timur", address: "Jl. Raya Bogor, Kramat Jati", latitude: -6.2794, longitude: 106.8707, lag: 0, source: "panel" },
  { name: "Pasar Minggu", slug: "pasar-minggu", region: "dki-jakarta", city: "Jakarta Selatan", address: "Jl. Raya Pasar Minggu", latitude: -6.284, longitude: 106.8445, lag: 1, source: "pihps" },
  { name: "Pasar Induk Caringin", slug: "pasar-induk-caringin", region: "jawa-barat", city: "Bandung", address: "Jl. Soekarno-Hatta, Caringin", latitude: -6.9436, longitude: 107.5753, lag: 0, source: "panel" },
  { name: "Pasar Ciroyom", slug: "pasar-ciroyom", region: "jawa-barat", city: "Bandung", address: "Jl. Ciroyom, Andir", latitude: -6.9136, longitude: 107.5857, lag: 2, source: "pihps" },
  { name: "Pasar Johar", slug: "pasar-johar", region: "jawa-tengah", city: "Semarang", address: "Jl. Agus Salim, Semarang Tengah", latitude: -6.9717, longitude: 110.4277, lag: 0, source: "panel" },
  { name: "Pasar Banyumanik", slug: "pasar-banyumanik", region: "jawa-tengah", city: "Semarang", address: "Jl. Setiabudi, Banyumanik", latitude: -7.0612, longitude: 110.4167, lag: 3, source: "komunitas" },
  { name: "Pasar Keputran", slug: "pasar-keputran", region: "jawa-timur", city: "Surabaya", address: "Jl. Keputran Pasar, Tegalsari", latitude: -7.2598, longitude: 112.7364, lag: 0, source: "panel" },
  { name: "Pasar Wonokromo", slug: "pasar-wonokromo", region: "jawa-timur", city: "Surabaya", address: "Jl. Wonokromo, Surabaya", latitude: -7.3018, longitude: 112.7376, lag: 1, source: "pihps" },
  { name: "Pasar Petisah", slug: "pasar-petisah", region: "sumatera-utara", city: "Medan", address: "Jl. Gatot Subroto, Medan Petisah", latitude: 3.5909, longitude: 98.6557, lag: 0, source: "pihps" },
  { name: "Pasar Simpang Limun", slug: "pasar-simpang-limun", region: "sumatera-utara", city: "Medan", address: "Jl. Sisingamangaraja, Medan Kota", latitude: 3.5601, longitude: 98.6913, lag: 2, source: "panel" },
  { name: "Pasar Terong", slug: "pasar-terong", region: "sulawesi-selatan", city: "Makassar", address: "Jl. Kerung-Kerung, Makassar", latitude: -5.1428, longitude: 119.4215, lag: 0, source: "panel" },
  { name: "Pasar Daya", slug: "pasar-daya", region: "sulawesi-selatan", city: "Makassar", address: "Jl. Perintis Kemerdekaan, Daya", latitude: -5.1052, longitude: 119.4876, lag: 1, source: "pihps" },
  { name: "Pasar Badung", slug: "pasar-badung", region: "bali", city: "Denpasar", address: "Jl. Gajah Mada, Denpasar Barat", latitude: -8.6493, longitude: 115.2113, lag: 0, source: "pihps" },
  { name: "Pasar Kreneng", slug: "pasar-kreneng", region: "bali", city: "Denpasar", address: "Jl. Kreneng, Denpasar Timur", latitude: -8.6469, longitude: 115.2253, lag: 1, source: "komunitas" },
  { name: "Pasar Segiri", slug: "pasar-segiri", region: "kalimantan-timur", city: "Samarinda", address: "Jl. Layur, Samarinda Ulu", latitude: -0.4798, longitude: 117.1345, lag: 0, source: "panel" },
  { name: "Pasar Sungai Dama", slug: "pasar-sungai-dama", region: "kalimantan-timur", city: "Samarinda", address: "Jl. KH. Ahmad Dahlan, Samarinda Ilir", latitude: -0.5096, longitude: 117.1595, lag: 5, source: "pihps" },
];

export const SOURCES = [
  {
    key: "panel",
    name: "Panel Harga Pangan — Badan Pangan Nasional",
    source_type: "official",
    base_url: "https://panelharga.badanpangan.go.id",
    description: "Data harga pangan harian tingkat provinsi dan kabupaten/kota.",
    update_frequency: "Harian",
    terms_url: "https://panelharga.badanpangan.go.id",
  },
  {
    key: "pihps",
    name: "PIHPS — Bank Indonesia",
    source_type: "official",
    base_url: "https://www.bi.go.id/hargapangan",
    description: "Pusat Informasi Harga Pangan Strategis, survei harga pasar mingguan/harian.",
    update_frequency: "Harian",
    terms_url: "https://www.bi.go.id",
  },
  {
    key: "komunitas",
    name: "Kontribusi Komunitas",
    source_type: "community",
    base_url: null,
    description: "Laporan harga yang dikirim pengguna dan telah diverifikasi moderator.",
    update_frequency: "Berkala",
    terms_url: null,
  },
  {
    key: "admin",
    name: "Input Manual Admin MERCATO",
    source_type: "manual",
    base_url: null,
    description: "Entri manual untuk kebutuhan verifikasi awal dan koreksi data.",
    update_frequency: "Ad-hoc",
    terms_url: null,
  },
];

export interface CommoditySeed {
  name: string;
  slug: string;
  category: string;
  unit: string;
  base: number;
  volatility: number;
  drift: number;
  shock: number;
  description: string;
}

export const COMMODITIES: CommoditySeed[] = [
  { name: "Beras Premium", slug: "beras-premium", category: "beras-serealia", unit: "kg", base: 15200, volatility: 0.008, drift: 0.03, shock: 0, description: "Beras putih premium kualitas medium, kemasan eceran pasar tradisional." },
  { name: "Beras Medium", slug: "beras-medium", category: "beras-serealia", unit: "kg", base: 13200, volatility: 0.007, drift: 0.02, shock: 0, description: "Beras putih medium dengan kadar pecah relatif lebih tinggi." },
  { name: "Jagung Pipil", slug: "jagung-pipil", category: "beras-serealia", unit: "kg", base: 7200, volatility: 0.012, drift: 0.01, shock: -0.02, description: "Jagung pipil kering untuk pangan dan pakan." },
  { name: "Cabai Rawit Merah", slug: "cabai-rawit-merah", category: "sayuran", unit: "kg", base: 56000, volatility: 0.045, drift: 0.05, shock: 0.16, description: "Cabai rawit merah segar dengan volatilitas harga tinggi." },
  { name: "Cabai Merah Keriting", slug: "cabai-merah-keriting", category: "sayuran", unit: "kg", base: 44000, volatility: 0.04, drift: 0.03, shock: 0.07, description: "Cabai merah keriting segar, banyak digunakan industri rumah tangga." },
  { name: "Bawang Merah", slug: "bawang-merah", category: "sayuran", unit: "kg", base: 38000, volatility: 0.032, drift: 0.02, shock: 0.04, description: "Bawang merah lokal, umumnya berasal dari Brebes dan Enrekang." },
  { name: "Bawang Putih", slug: "bawang-putih", category: "sayuran", unit: "kg", base: 40500, volatility: 0.025, drift: 0.01, shock: -0.02, description: "Bawang putih kating, sebagian besar pasokan impor." },
  { name: "Tomat Merah", slug: "tomat-merah", category: "sayuran", unit: "kg", base: 13500, volatility: 0.055, drift: 0.02, shock: -0.1, description: "Tomat merah segar, sangat dipengaruhi musim panen." },
  { name: "Kentang", slug: "kentang", category: "sayuran", unit: "kg", base: 18200, volatility: 0.018, drift: 0.02, shock: 0.01, description: "Kentang konsumsi varietas Granola." },
  { name: "Kubis", slug: "kubis", category: "sayuran", unit: "kg", base: 9200, volatility: 0.025, drift: 0.01, shock: 0.03, description: "Kubis segar dataran tinggi." },
  { name: "Wortel", slug: "wortel", category: "sayuran", unit: "kg", base: 15000, volatility: 0.02, drift: 0.02, shock: -0.01, description: "Wortel segar dari sentra produksi dataran tinggi." },
  { name: "Jeruk", slug: "jeruk", category: "buah-buahan", unit: "kg", base: 22500, volatility: 0.02, drift: 0.02, shock: 0.02, description: "Jeruk manis lokal, campuran varietas siam dan keprok." },
  { name: "Pisang", slug: "pisang", category: "buah-buahan", unit: "kg", base: 14800, volatility: 0.018, drift: 0.01, shock: 0, description: "Pisang cavendish dan susu untuk konsumsi rumah tangga." },
  { name: "Mangga", slug: "mangga", category: "buah-buahan", unit: "kg", base: 25500, volatility: 0.028, drift: 0.02, shock: 0.03, description: "Mangga harum manis dan gadung pada musim panen." },
  { name: "Apel", slug: "apel", category: "buah-buahan", unit: "kg", base: 30500, volatility: 0.015, drift: 0.01, shock: 0, description: "Apel impor kualitas medium, dominan dari stok distributor." },
  { name: "Daging Sapi", slug: "daging-sapi", category: "daging", unit: "kg", base: 136000, volatility: 0.009, drift: 0.025, shock: 0.02, description: "Daging sapi segar bagian paha, mutu I." },
  { name: "Daging Ayam", slug: "daging-ayam", category: "daging", unit: "kg", base: 38000, volatility: 0.018, drift: 0.02, shock: 0.03, description: "Karkas ayam broiler segar." },
  { name: "Ikan Bandeng", slug: "ikan-bandeng", category: "ikan-hasil-laut", unit: "kg", base: 32500, volatility: 0.02, drift: 0.02, shock: 0.01, description: "Ikan bandeng segar ukuran konsumsi." },
  { name: "Ikan Tongkol", slug: "ikan-tongkol", category: "ikan-hasil-laut", unit: "kg", base: 30000, volatility: 0.025, drift: 0.02, shock: 0.02, description: "Ikan tongkol segar hasil tangkapan harian." },
  { name: "Udang", slug: "udang", category: "ikan-hasil-laut", unit: "kg", base: 90000, volatility: 0.03, drift: 0.03, shock: 0.02, description: "Udang vaname ukuran sedang, segar." },
  { name: "Telur Ayam", slug: "telur-ayam", category: "telur-susu", unit: "kg", base: 29000, volatility: 0.02, drift: 0.02, shock: 0.02, description: "Telur ayam ras segar, satuan kilogram." },
  { name: "Susu UHT", slug: "susu-uht", category: "telur-susu", unit: "L", base: 21500, volatility: 0.006, drift: 0.01, shock: 0, description: "Susu UHT full cream kemasan satu liter." },
  { name: "Minyak Goreng", slug: "minyak-goreng", category: "minyak-bahan-pangan", unit: "L", base: 17200, volatility: 0.007, drift: 0.01, shock: 0.01, description: "Minyak goreng sawit kemasan sederhana." },
  { name: "Gula Pasir", slug: "gula-pasir", category: "minyak-bahan-pangan", unit: "kg", base: 17000, volatility: 0.009, drift: 0.015, shock: 0.01, description: "Gula pasir kristal putih konsumsi rumah tangga." },
  { name: "Tepung Terigu", slug: "tepung-terigu", category: "minyak-bahan-pangan", unit: "kg", base: 12300, volatility: 0.007, drift: 0.01, shock: 0, description: "Tepung terigu serbaguna kemasan eceran." },
  { name: "Garam", slug: "garam", category: "bumbu-rempah", unit: "kg", base: 8500, volatility: 0.01, drift: 0.01, shock: 0, description: "Garam beryodium konsumsi rumah tangga." },
  { name: "Kopi Robusta", slug: "kopi-robusta", category: "komoditas-perkebunan", unit: "kg", base: 87000, volatility: 0.022, drift: 0.04, shock: 0.03, description: "Biji kopi robusta kering, tingkat petani hingga pasar." },
  { name: "Kakao", slug: "kakao", category: "komoditas-perkebunan", unit: "kg", base: 61000, volatility: 0.02, drift: 0.03, shock: 0.02, description: "Biji kakao fermentasi kering." },
];
