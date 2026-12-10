export interface ReviewInput {
  restaurant_id: string;
  rating: number;
  comment: string | null;
  price_paid: number | null;
  author_name: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateReview(
  body: unknown,
): { ok: true; value: ReviewInput } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) return { ok: false, error: "Body không hợp lệ" };
  const b = body as Record<string, unknown>;

  if (typeof b.restaurant_id !== "string" || !UUID.test(b.restaurant_id))
    return { ok: false, error: "restaurant_id không hợp lệ" };
  if (!Number.isInteger(b.rating) || (b.rating as number) < 1 || (b.rating as number) > 5)
    return { ok: false, error: "rating phải là số nguyên 1-5" };

  let price: number | null = null;
  if (b.price_paid != null && b.price_paid !== "") {
    if (!Number.isInteger(b.price_paid) || (b.price_paid as number) < 0 || (b.price_paid as number) > 2_000_000)
      return { ok: false, error: "price_paid phải là số nguyên 0-2.000.000 (VND)" };
    price = b.price_paid as number;
  }

  const comment = typeof b.comment === "string" ? b.comment.trim().slice(0, 1000) : "";
  const author = typeof b.author_name === "string" ? b.author_name.trim().slice(0, 60) : "";

  return {
    ok: true,
    value: {
      restaurant_id: b.restaurant_id,
      rating: b.rating as number,
      comment: comment || null,
      price_paid: price,
      author_name: author || "Sinh viên Greenwich",
    },
  };
}
