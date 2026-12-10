// Lấy quán quanh Greenwich HN từ Google Places API (New) → upsert vào Supabase.
// Chạy: npm run seed:places   (cần GOOGLE_PLACES_API_KEY + SUPABASE_SERVICE_ROLE_KEY trong .env.local)
import { supabaseAdmin } from "../lib/supabase/server";
import { SCHOOL } from "../lib/restaurants";

const RADIUS_M = 1000;
// Mỗi request tối đa 20 quán → gọi theo nhiều loại rồi gộp theo place id
const TYPE_GROUPS = [["restaurant"], ["cafe"], ["fast_food_restaurant", "meal_takeaway"], ["bakery"]];
const FIELD_MASK = [
  "places.id", "places.displayName", "places.formattedAddress", "places.location",
  "places.rating", "places.userRatingCount", "places.priceLevel",
  "places.regularOpeningHours.periods", "places.photos", "places.reviews",
].join(",");

const PRICE_LEVEL: Record<string, number> = {
  PRICE_LEVEL_FREE: 0, PRICE_LEVEL_INEXPENSIVE: 1, PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3, PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

interface GPlace {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  regularOpeningHours?: { periods?: { open: any; close?: any }[] };
  photos?: { name: string }[];
  reviews?: { rating: number; originalText?: { text: string }; text?: { text: string };
    authorAttribution?: { displayName?: string } }[];
}

async function search(types: string[], key: string): Promise<GPlace[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      includedTypes: types,
      maxResultCount: 20,
      languageCode: "vi",
      locationRestriction: {
        circle: { center: { latitude: SCHOOL.lat, longitude: SCHOOL.lng }, radius: RADIUS_M },
      },
    }),
  });
  if (!res.ok) throw new Error(`Places ${types}: ${res.status} ${await res.text()}`);
  return ((await res.json()).places ?? []) as GPlace[];
}

async function main() {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("Thiếu GOOGLE_PLACES_API_KEY");

  const byId = new Map<string, GPlace>();
  for (const types of TYPE_GROUPS) for (const p of await search(types, key)) byId.set(p.id, p);
  console.log(`Tìm thấy ${byId.size} quán`);

  const db = supabaseAdmin();
  for (const p of byId.values()) {
    const { data: row, error } = await db
      .from("restaurants")
      .upsert(
        {
          google_place_id: p.id,
          name: p.displayName?.text ?? "Không tên",
          address: p.formattedAddress ?? null,
          lat: p.location.latitude,
          lng: p.location.longitude,
          // Ảnh: lưu photo reference; build URL ở client/API khi cần (kèm key đã giới hạn referrer)
          photo_url: p.photos?.[0]?.name ?? null,
          google_rating: p.rating ?? null,
          google_ratings_total: p.userRatingCount ?? 0,
          price_level: p.priceLevel ? (PRICE_LEVEL[p.priceLevel] ?? null) : null,
          opening_hours: p.regularOpeningHours?.periods
            ? { periods: p.regularOpeningHours.periods }
            : null,
          data_source: "google",
        },
        { onConflict: "google_place_id" },
      )
      .select("id")
      .single();
    if (error) { console.error(p.displayName?.text, error.message); continue; }

    // Review Google: xoá bản cũ rồi chèn lại để chạy seed nhiều lần không bị trùng
    await db.from("reviews").delete().eq("restaurant_id", row.id).eq("source", "google");
    const reviews = (p.reviews ?? []).slice(0, 5).map((r) => ({
      restaurant_id: row.id,
      source: "google",
      author_name: r.authorAttribution?.displayName ?? "Google user",
      rating: Math.round(r.rating),
      comment: r.originalText?.text ?? r.text?.text ?? null,
    }));
    if (reviews.length) {
      const { error: e2 } = await db.from("reviews").insert(reviews);
      if (e2) console.error("reviews", e2.message);
    }
  }
  console.log("Xong. Nguồn dữ liệu: Google Maps");
}

main().catch((e) => { console.error(e); process.exit(1); });
