import type { Kelas } from "@prisma/client";

// Urutan Kelas dari termurah ke termahal (dipakai utk tampilan/sortir).
export const KELAS_ORDER: Kelas[] = [
  "LOW_COST",
  "ECONOMY",
  "STANDARD",
  "MEDIUM_LUXURY",
  "COMMERCIAL",
  "LUXURY",
  "BUILT_UP",
];

export const KELAS_LABEL: Record<string, string> = {
  LOW_COST: "Low Cost",
  ECONOMY: "Economy",
  STANDARD: "Standard",
  MEDIUM_LUXURY: "Medium Luxury",
  COMMERCIAL: "Commercial",
  LUXURY: "Luxury",
  BUILT_UP: "Built Up / CBU",
};

// Harga per jam untuk tiap Kelas. Saat ini semua sama (256.410) mengikuti sheet
// Flat Rate Toyota, kecuali ingin dibedakan nanti tinggal ubah angkanya di sini.
// Commercial sengaja disamakan dengan Medium Luxury sesuai instruksi.
export const KELAS_HARGA_PER_JAM: Record<Kelas, number> = {
  LOW_COST: 256410,
  ECONOMY: 256410,
  STANDARD: 256410,
  MEDIUM_LUXURY: 256410,
  COMMERCIAL: 256410, // = Medium Luxury
  LUXURY: 256410,
  BUILT_UP: 256410,
};

// Rasio LuxuryFactor (AmountRate / EconomyRate), dari tabel "Perhitungan" di sheet Flat Rate Toyota.
export const LUXURY_FACTOR_RATIO: Record<number, number> = {
  1: 231000 / 231000,
  2: 297000 / 231000,
  3: 511000 / 231000,
  4: 580000 / 231000,
  5: 1272000 / 231000,
  6: 163000 / 231000,
  7: 163000 / 231000,
  8: 201000 / 231000,
};

// Daftar kata kunci model -> Kelas. Dicek berurutan dari atas, yang paling spesifik ditaruh
// di atas yang generik (mis. "corolla cross" sebelum "corolla").
const KELAS_KEYWORDS: { keyword: string; kelas: Kelas }[] = [
  // Built Up / CBU (model spesial, bukan Prado)
  { keyword: "alphard", kelas: "BUILT_UP" },
  { keyword: "vellfire", kelas: "BUILT_UP" },
  { keyword: "land cruiser 300", kelas: "BUILT_UP" },
  { keyword: "lc300", kelas: "BUILT_UP" },
  // Luxury
  { keyword: "land cruiser prado", kelas: "LUXURY" },
  { keyword: "lc prado", kelas: "LUXURY" },
  { keyword: "prado", kelas: "LUXURY" },
  { keyword: "camry", kelas: "LUXURY" },
  { keyword: "land cruiser", kelas: "BUILT_UP" }, // land cruiser lain (non-Prado) -> Built Up
  { keyword: "landcruiser", kelas: "BUILT_UP" },
  // Commercial
  { keyword: "hiace", kelas: "COMMERCIAL" },
  { keyword: "hilux", kelas: "COMMERCIAL" },
  { keyword: "dyna", kelas: "COMMERCIAL" },
  // Medium Luxury
  { keyword: "innova", kelas: "MEDIUM_LUXURY" },
  { keyword: "fortuner", kelas: "MEDIUM_LUXURY" },
  // Standard
  { keyword: "corolla cross", kelas: "STANDARD" },
  { keyword: "corolla altis", kelas: "STANDARD" },
  { keyword: "corolla", kelas: "STANDARD" },
  // Economy
  { keyword: "avanza", kelas: "ECONOMY" },
  { keyword: "veloz", kelas: "ECONOMY" },
  { keyword: "rush", kelas: "ECONOMY" },
  { keyword: "sienta", kelas: "ECONOMY" },
  { keyword: "yaris", kelas: "ECONOMY" },
  { keyword: "vios", kelas: "ECONOMY" },
  { keyword: "raize", kelas: "ECONOMY" },
  // Low Cost
  { keyword: "agya", kelas: "LOW_COST" },
  { keyword: "calya", kelas: "LOW_COST" },
];

/**
 * Tebak Kelas dari teks nama model kendaraan (free text).
 * Mengembalikan null jika tidak ada kata kunci yang cocok — biar diisi manual.
 */
export function classifyKelas(modelText: string | null | undefined): Kelas | null {
  if (!modelText) return null;
  const text = modelText.toLowerCase();
  for (const { keyword, kelas } of KELAS_KEYWORDS) {
    if (text.includes(keyword)) return kelas;
  }
  return null;
}

export type JasaKatalogLike = {
  flatRate: number;
  difficultyFactor: number;
  luxuryFactorCode: number;
  hargaLangsung?: number | null;
};

/**
 * Hitung harga jasa dari katalog Flat Rate untuk Kelas mobil tertentu.
 * Kalau item punya hargaLangsung (harga jual langsung, mis. dari kategori OPL), harga itu
 * dipakai apa adanya tanpa dikali Kelas — tidak butuh Kelas mobil sama sekali.
 * Kalau tidak, Harga = FlatRate(jam) x HargaPerJam(Kelas) x DifficultyFactor x RasioLuxuryFactor
 */
export function hitungHargaJasaKatalog(item: JasaKatalogLike, kelas: Kelas | null): number {
  if (item.hargaLangsung != null) return Math.round(item.hargaLangsung);
  if (!kelas) throw new Error("Kelas mobil belum diisi untuk item flat rate ini.");
  const hargaKelas = KELAS_HARGA_PER_JAM[kelas];
  const luxuryRatio = LUXURY_FACTOR_RATIO[item.luxuryFactorCode] ?? 1;
  const harga = item.flatRate * hargaKelas * item.difficultyFactor * luxuryRatio;
  return Math.round(harga);
}

/** True kalau item butuh Kelas mobil untuk dihitung (bukan harga langsung). */
export function butuhKelas(item: Pick<JasaKatalogLike, "hargaLangsung">): boolean {
  return item.hargaLangsung == null;
}
