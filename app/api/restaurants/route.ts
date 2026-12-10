import { type NextRequest, NextResponse } from "next/server";
import { fetchRestaurants } from "@/lib/queries";
import { filterRestaurants, parseFilters } from "@/lib/restaurants";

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
