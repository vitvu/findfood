// Hiển thị theo quy ước trong CLAUDE.md (mục "Dành cho UI").
export const TAG_LABELS: Record<string, string> = {
  "o-cam": "Có ổ cắm",
  wifi: "Wifi",
  "ngoi-hoc": "Ngồi học được",
  "an-nhanh": "Ăn nhanh <15'",
  "ship-truong": "Ship tới trường",
};
export const TAG_ICONS: Record<string, string> = {
  "o-cam": "🔌", wifi: "📶", "ngoi-hoc": "📚", "an-nhanh": "⚡", "ship-truong": "🛵",
};

export const tagLabel = (slug: string) => TAG_LABELS[slug] ?? slug;

export function formatPrice(vnd: number | null): string {
  if (vnd == null) return "Chưa có giá";
  return vnd % 1000 === 0 ? `${vnd / 1000}k` : `${vnd.toLocaleString("vi-VN")}đ`;
}

export function formatPriceLong(vnd: number | null): string {
  return vnd == null ? "Chưa có giá" : `${vnd.toLocaleString("vi-VN")}đ`;
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function photoSrc(photo: string | null, w = 400): string | null {
  return photo ? `/api/photo?name=${encodeURIComponent(photo)}&w=${w}` : null;
}
