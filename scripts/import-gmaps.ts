// Nhập quán + vài đánh giá cào từ Google Maps (file JSON của agent crawl) vào Supabase.
// Chạy: npm run import:gmaps -- path/to/gmaps-places.json   (cần SUPABASE_SERVICE_ROLE_KEY trong .env.local)
// Cần chạy supabase/003_gmaps.sql trước. Chạy lại nhiều lần không trùng (upsert theo google_place_id).
import { readFileSync } from "node:fs";
import { supabaseAdmin } from "../lib/supabase/server";

interface GReview { author?: string; rating?: number | string; text?: string; when?: string }
interface GPlace {
  google_id: string; name: string; lat: number; lng: number; category?: string | null; address?: string | null;
  price_text?: string | null; rating?: number | null; ratings_total?: number | null; phone?: string | null;
  photo_cover?: string | null; photos?: string[]; reviews?: GReview[];
}

const toInt = (v: unknown) => { const n = Math.round(Number(String(v ?? "").replace(",", ".").match(/[\d.]+/)?.[0])); return Number.isFinite(n) ? n : null; };

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Dùng: npm run import:gmaps -- gmaps-places.json");
  const places = (JSON.parse(readFileSync(file, "utf8")) as GPlace[]).filter((p) => p.google_id && p.name && p.lat && p.lng);
  const db = supabaseAdmin();

  const rows = places.map((p) => ({
    google_place_id: p.google_id, name: p.name, address: p.address ?? null, lat: p.lat, lng: p.lng,
    // Danh sách tìm kiếm đôi khi trả điểm "4,2(11)" ở chỗ loại quán → bỏ
    cuisine: p.category && !/^[\d,]+\(/.test(p.category) ? p.category : null, google_rating: p.rating ?? null, google_ratings_total: p.ratings_total ?? null,
    price_text: p.price_text ?? null, phone: p.phone ?? null,
    photo_url: p.photo_cover ?? p.photos?.[0] ?? null, photos: p.photos?.length ? p.photos : null,
    data_source: "google",
  }));
  let res = await db.from("restaurants").upsert(rows, { onConflict: "google_place_id" }).select("id, google_place_id");
  if (res.error && /photos|phone|price_text/.test(res.error.message)) {
    // DB chưa chạy supabase/003_gmaps.sql: bỏ 3 cột mới, chạy SQL rồi import lại để bổ sung
    console.warn("Chưa có cột photos/phone/price_text → bỏ qua 3 trường này. Chạy supabase/003_gmaps.sql rồi import lại.");
    const slim = rows.map(({ photos: _p, phone: _ph, price_text: _pt, ...r }) => r);
    res = await db.from("restaurants").upsert(slim, { onConflict: "google_place_id" }).select("id, google_place_id");
  }
  const { data, error } = res;
  if (error) throw error;
  const idOf = new Map(data.map((r) => [r.google_place_id as string, r.id as string]));
  console.log(`Đã upsert ${data.length} quán.`);

  // Đánh giá Google: xoá bản cũ của các quán này rồi nạp lại (tối đa 3/quán)
  const ids = [...idOf.values()];
  const del = await db.from("reviews").delete().in("restaurant_id", ids).eq("source", "google");
  if (del.error) throw del.error;
  const reviews = places.flatMap((p) =>
    (p.reviews ?? []).slice(0, 3).flatMap((r) => {
      const rating = toInt(r.rating);
      if (!rating || rating < 1 || rating > 5) return [];
      return [{ restaurant_id: idOf.get(p.google_id)!, source: "google", author_name: (r.author || "Google user").slice(0, 60),
        rating, comment: r.text?.slice(0, 1000) || null, price_paid: null }];
    }));
  if (reviews.length) {
    const ins = await db.from("reviews").insert(reviews);
    if (ins.error) throw ins.error;
  }
  console.log(`Đã nạp ${reviews.length} đánh giá Google. Nguồn: Google Maps`);
}

main().catch((e) => { console.error(e); process.exit(1); });
