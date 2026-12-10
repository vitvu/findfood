import type { TagSlug } from "@/lib/types";
import type { ExtractedQuery } from "./types";
import { normalizeVi } from "./normalize";

// Rút bộ lọc từ câu hỏi tiếng Việt bằng luật thuần (không gọi AI): rẻ, test được, chạy offline.
// Mọi regex chạy trên văn bản đã bỏ dấu (normalizeVi).

const DIGIT_WORDS: Record<string, number> = {
  mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, nham: 5,
  sau: 6, bay: 7, tam: 8, chin: 9,
};
const D = "(mot|hai|ba|bon|tu|nam|sau|bay|tam|chin)";
const UNIT_MUL: Record<string, number> = {
  k: 1000, nghin: 1000, ngan: 1000, tr: 1_000_000, trieu: 1_000_000,
  d: 1, vnd: 1, dong: 1,
};

const WORD_MONEY = new RegExp(
  `\\b(?:${D} muoi(?: (mot|hai|ba|bon|tu|nam|lam|nham|sau|bay|tam|chin))?|${D} (lam|nham)|muoi(?: ${D})?|${D})\\s+(nghin|ngan|k)\\b`,
);
const DIGIT_MONEY = /(\d+(?:[.,]\d+)*)\s*(k|nghin|ngan|trieu|tr|vnd|dong|d)?\b/g;

function parseDigits(raw: string): number {
  if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) return Number(raw.replace(/[.,]/g, ""));
  return parseFloat(raw.replace(",", "."));
}

/** Trả về số tiền VND đầu tiên tìm thấy trong câu, hoặc null. */
export function parseMoney(text: string): number | null {
  const t = normalizeVi(text);

  for (const m of t.matchAll(DIGIT_MONEY)) {
    const value = parseDigits(m[1]);
    const unit = m[2];
    if (unit) return Math.round(value * UNIT_MUL[unit]);
    if (value >= 1000) return Math.round(value); // "50000" không đơn vị
  }

  const w = t.match(WORD_MONEY);
  if (w) {
    const [, tens, ones, d2, ones2, unitTensOnly, single] = w;
    let n: number;
    if (tens) n = DIGIT_WORDS[tens] * 10 + (ones ? DIGIT_WORDS[ones] ?? 0 : 0);
    else if (d2) n = DIGIT_WORDS[d2] * 10 + DIGIT_WORDS[ones2];
    else if (single) n = DIGIT_WORDS[single];
    else n = 10 + (unitTensOnly ? DIGIT_WORDS[unitTensOnly] : 0);
    return n * 1000;
  }
  return null;
}

function parsePeople(t: string): number | undefined {
  const m = t.match(new RegExp(`\\b(\\d+|${D}|muoi)\\s+(nguoi|dua|thang|ban)\\b`));
  if (!m) return undefined;
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : m[1] === "muoi" ? 10 : DIGIT_WORDS[m[1]];
  return n > 0 && n <= 50 ? n : undefined;
}

function parseDistance(t: string): number | undefined {
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(km|met|m)\b/);
  if (m) {
    const v = parseFloat(m[1].replace(",", "."));
    return Math.round(m[2] === "km" ? v * 1000 : v);
  }
  if (/\b(gan|sat truong|di bo)\b/.test(t)) return 500;
  return undefined;
}

const TAG_RULES: [TagSlug, RegExp][] = [
  ["o-cam", /\b(o cam|cam sac|sac (pin|may|dien thoai|laptop))\b/],
  ["wifi", /\bwi-?fi\b/],
  ["ngoi-hoc", /\b(ngoi hoc|hoc bai|hoc nhom|on thi|on bai|lam bai|lam do an|chay deadline)\b/],
  ["an-nhanh", /\b(an nhanh|nhanh gon|gap|kip gio|vao lop)\b/],
  ["ship-truong", /\b(ship|giao)\b/],
];

// Cụm dài đặt trước để "bun cha" thắng "bun".
const DISHES = [
  "bun bo hue", "bun dau", "bun cha", "bun ca", "bun rieu", "banh mi", "banh cuon",
  "com rang", "com tam", "com ga", "ga ran", "tra sua", "ca phe", "cafe", "pizza",
  "pho", "bun", "com", "mien", "chao", "xoi", "lau", "nuong", "mi",
].sort((a, b) => b.length - a.length);

export function extractQuery(message: string): ExtractedQuery {
  const t = normalizeVi(message);
  const filters: ExtractedQuery["filters"] = {};
  const people = parsePeople(t);

  // Bỏ cụm "N người" trước khi tìm tiền để "4 người" không bị hiểu nhầm.
  const money = parseMoney(t.replace(/\b\d+\s+(nguoi|dua|thang|ban)\b/g, " "));
  if (money !== null) {
    const isTotal = /\b(tong|ca nhom|chung|het)\b/.test(t);
    filters.maxPrice =
      people && people > 1 && (isTotal || money >= people * 20000)
        ? Math.round(money / people / 1000) * 1000
        : money;
  } else if (/\b(re|binh dan)\b/.test(t)) {
    filters.maxPrice = 35000;
  }

  const distance = parseDistance(t);
  if (distance !== undefined) filters.maxDistance = distance;

  const tags = TAG_RULES.filter(([, re]) => re.test(t)).map(([slug]) => slug);
  if (tags.length) filters.tags = tags;

  if (/\b(con mo|dang mo|mo cua|gio nay|bay gio|luc nay)\b/.test(t)) filters.openNow = true;

  const dish = DISHES.find((d) => new RegExp(`\\b${d}\\b`).test(t));
  if (dish) filters.q = dish;

  return people ? { filters, people } : { filters };
}
