import type { RestaurantFilters } from "@/lib/types";

/** Thứ tự nới khi không có quán khớp. Giữ món (q) tới cuối vì đó là ý chính của người hỏi. */
const RELAX_ORDER: (keyof RestaurantFilters)[] = ["openNow", "maxDistance", "maxPrice", "tags"];

/** Bước 0 là bộ lọc gốc, mỗi bước sau bỏ thêm một điều kiện đang có. */
export function relaxSteps(filters: RestaurantFilters): RestaurantFilters[] {
  const steps: RestaurantFilters[] = [{ ...filters }];
  let current = { ...filters };
  for (const key of RELAX_ORDER) {
    if (current[key] === undefined) continue;
    current = { ...current };
    delete current[key];
    steps.push(current);
  }
  return steps;
}
