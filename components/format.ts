// Hiển thị theo quy ước trong CLAUDE.md (mục "Dành cho UI").
export const TAG_LABELS: Record<string, string> = {
  "o-cam": "Có ổ cắm",
  wifi: "Wifi",
  "ngoi-hoc": "Ngồi học được",
  "an-nhanh": "Ăn nhanh <15'",
  "ship-truong": "Ship tới trường",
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

// Loại món từ OpenStreetMap (cuisine có thể "a;b"). Lấy cái đầu tiên biết được. Icon ở components/icons.tsx.
export type CuisineKind =
  | "coffee" | "bubble-tea" | "tea" | "ice-cream" | "noodle" | "breakfast" | "asian" | "pizza"
  | "burger" | "sandwich" | "chicken" | "seafood" | "steak" | "grill" | "other";

const CUISINES: Record<string, [CuisineKind, string]> = {
  coffee_shop: ["coffee", "Cà phê"], bubble_tea: ["bubble-tea", "Trà sữa"], tea: ["tea", "Trà"], ice_cream: ["ice-cream", "Kem"],
  vietnamese: ["noodle", "Món Việt"], regional: ["noodle", "Món vùng miền"], noodle: ["noodle", "Bún, mì"],
  breakfast: ["breakfast", "Ăn sáng"], korean: ["asian", "Món Hàn"], japanese: ["asian", "Món Nhật"],
  thai: ["asian", "Món Thái"], asian: ["asian", "Món Á"], pizza: ["pizza", "Pizza"], burger: ["burger", "Burger"],
  sandwich: ["sandwich", "Bánh mì kẹp"], chicken: ["chicken", "Gà"], seafood: ["seafood", "Hải sản"],
  steak_house: ["steak", "Bít tết"], bbq: ["grill", "Nướng"],
};

export function cuisineInfo(cuisine: string | null | undefined): { kind: CuisineKind; label: string | null } {
  for (const raw of (cuisine ?? "").split(";")) {
    const k = raw.trim().toLowerCase();
    if (CUISINES[k]) return { kind: CUISINES[k][0], label: CUISINES[k][1] };
    if (/lẩu|nướng|nhậu/i.test(raw)) return { kind: "grill", label: "Lẩu, nướng" };
  }
  return { kind: "other", label: null };
}
