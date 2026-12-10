import { validateReview, type ReviewInput } from "./validation";

// Tiêu đề câu hỏi Google Form — dùng chung cho script tạo Form và script import.
// Đổi tiêu đề ở đây thì phải tạo lại Form.
export const Q = {
  restaurant: "Quán bạn đã ăn",
  rating: "Chấm điểm (1-5 sao)",
  price: "Giá 1 suất bạn đã trả (VND)",
  comment: "Nhận xét",
  tags: "Quán có gì? (chọn nếu đúng)",
  name: "Tên bạn (không bắt buộc)",
} as const;

const key = (s: string) => s.trim().toLowerCase();

/** Nhãn dropdown duy nhất cho từng quán: tên trùng → kèm địa chỉ, không có địa chỉ → kèm khoảng cách. */
export function buildFormChoices(
  list: { id: string; name: string; address: string | null; distance_m: number }[],
): { label: string; id: string }[] {
  const count = new Map<string, number>();
  for (const r of list) count.set(key(r.name), (count.get(key(r.name)) ?? 0) + 1);
  const used = new Set<string>();
  return list.map((r) => {
    const name = r.name.trim();
    let label = (count.get(key(r.name)) ?? 0) > 1 ? `${name} — ${r.address ?? `cách ${r.distance_m}m`}` : name;
    const base = label;
    for (let i = 2; used.has(key(label)); i++) label = `${base} (${i})`;
    used.add(key(label));
    return { label, id: r.id };
  });
}

/** "30k", "30.000đ", "30" (hiểu là nghìn) → 30000; rỗng → null. */
function parsePrice(raw: string | undefined): number | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return n < 1000 ? n * 1000 : n;
}

export function parseFormRow(
  header: string[],
  row: string[],
  choices: Record<string, string>, // nhãn dropdown → restaurant_id
  tagByLabel: Record<string, string>, // nhãn tag → slug
): { ok: true; review: ReviewInput; tags: string[] } | { ok: false; error: string } {
  const col = (title: string) => {
    const i = header.findIndex((h) => h.trim() === title);
    return i >= 0 ? (row[i] ?? "").trim() : "";
  };
  const label = col(Q.restaurant);
  const restaurant_id = choices[label];
  if (!restaurant_id) return { ok: false, error: `không khớp quán "${label}"` };

  const v = validateReview({
    restaurant_id,
    rating: Number(col(Q.rating)),
    price_paid: parsePrice(col(Q.price)),
    comment: col(Q.comment),
    author_name: col(Q.name),
  });
  if (!v.ok) return v;

  const tags = col(Q.tags).split(",").map((t) => tagByLabel[t.trim()]).filter((t): t is string => !!t);
  return { ok: true, review: v.value, tags };
}
