export const NO_PRICE_TEXT = "chưa có giá thực tế";

function thousands(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Giá luôn lấy từ avg_price_paid trong DB. null → "chưa có giá thực tế", không đoán. */
export function formatPrice(avg: number | null): string {
  return avg === null ? NO_PRICE_TEXT : `~${thousands(avg)}đ/suất`;
}

export function formatDistance(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1).replace(".", ",")} km` : `${Math.round(m)} m`;
}

export const TAG_LABELS: Record<string, string> = {
  "o-cam": "có ổ cắm",
  wifi: "có wifi",
  "ngoi-hoc": "ngồi học được",
  "an-nhanh": "ăn nhanh <15 phút",
  "ship-truong": "ship tới trường",
};
