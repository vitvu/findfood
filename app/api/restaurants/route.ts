import { type NextRequest, NextResponse } from "next/server";
import { fetchRestaurants } from "@/lib/queries";
import { filterRestaurants, parseFilters } from "@/lib/restaurants";
import { findDuplicate, validateNewRestaurant } from "@/lib/new-restaurant";
import { supabaseAnon } from "@/lib/supabase/server";

// GET /api/restaurants?maxPrice=30000&maxDistance=800&q=bun&tags=wifi,o-cam&openNow=true
export async function GET(request: NextRequest) {
  try {
    const filters = parseFilters(request.nextUrl.searchParams);
    const list = filterRestaurants(await fetchRestaurants(), filters);
    // Danh sách không cần kèm toàn bộ review
    return NextResponse.json({
      count: list.length,
      restaurants: list.map(({ reviews: _reviews, ...r }) => r),
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

// POST /api/restaurants — sinh viên thêm quán chưa có trên bản đồ. Hiện ngay, nguồn "user".
// Body: { name, lat, lng, address?, cuisine?, opening_hours? ("06:00-14:00"), added_by? }
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }
  const v = validateNewRestaurant(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  try {
    const dup = findDuplicate(v.value, await fetchRestaurants());
    if (dup)
      return NextResponse.json(
        { error: "Quán này đã có", existing: { id: dup.id, name: dup.name } },
        { status: 409 },
      );
    const { data, error } = await supabaseAnon().from("restaurants").insert(v.value).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(data, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
