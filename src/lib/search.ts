const ALIASES: Record<string, string[]> = {
  cabe: ["cabai", "cabe"],
  cabai: ["cabai", "cabe"],
  beras: ["beras"],
  brambang: ["bawang"],
  bawang: ["bawang"],
  telor: ["telur"],
  telur: ["telur"],
  minyak: ["minyak"],
  gula: ["gula"],
  tepung: ["tepung"],
  daging: ["daging"],
  ayam: ["ayam"],
  sapi: ["sapi"],
  ikan: ["ikan"],
  sayur: ["sayur", "kubis", "wortel", "tomat", "kentang"],
  buah: ["buah", "jeruk", "pisang", "mangga", "apel"],
  rempah: ["bumbu", "garam", "merica"],
  kopi: ["kopi"],
  kakao: ["kakao", "cokelat"],
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SearchableCommodity {
  name: string;
  category_name: string;
  description: string | null;
}

/**
 * Lightweight relevance scoring with synonym support. Deliberately simple and
 * deterministic; there is no external search dependency in this MVP.
 */
export function commoditySearchScore(item: SearchableCommodity, query: string): number {
  const tokens = normalize(query).split(" ").filter(Boolean);
  if (!tokens.length) return 1;
  const name = normalize(item.name);
  const category = normalize(item.category_name);
  const description = normalize(item.description ?? "");
  let score = 0;

  for (const token of tokens) {
    const variants = ALIASES[token] ?? [token];
    let matched = 0;
    for (const variant of variants) {
      if (name === variant) matched = Math.max(matched, 8);
      else if (name.startsWith(variant)) matched = Math.max(matched, 6);
      else if (name.includes(variant)) matched = Math.max(matched, 5);
      else if (category.includes(variant)) matched = Math.max(matched, 3);
      else if (description.includes(variant)) matched = Math.max(matched, 1);
    }
    if (!matched) return 0;
    score += matched;
  }
  return score;
}

export function searchCommodities<T extends SearchableCommodity>(
  rows: T[],
  query: string,
): { row: T; score: number }[] {
  if (!query.trim()) return rows.map((row) => ({ row, score: 1 }));
  return rows
    .map((row) => ({ row, score: commoditySearchScore(row, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
}
