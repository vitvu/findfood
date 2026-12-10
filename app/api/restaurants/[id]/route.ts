import { type NextRequest, NextResponse } from "next/server";
import { fetchRestaurant } from "@/lib/queries";
import { summarize } from "@/lib/restaurants";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const r = await fetchRestaurant(id);
    if (!r) return NextResponse.json({ error: "Không tìm thấy quán" }, { status: 404 });
    return NextResponse.json(summarize(r));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
