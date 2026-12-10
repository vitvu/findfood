import { type NextRequest, NextResponse } from "next/server";

// restaurants.photo_url lưu photo resource name của Google: places/{placeId}/photos/{ref}
const PHOTO_NAME = /^places\/[\w-]+\/photos\/[\w-]+$/;

// GET /api/photo?name=places/.../photos/...&w=400 → redirect tới ảnh (key Places ở lại server)
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const name = sp.get("name") ?? "";
  if (!PHOTO_NAME.test(name)) return NextResponse.json({ error: "name không hợp lệ" }, { status: 400 });

  const w = Number(sp.get("w"));
  const width = Number.isInteger(w) && w > 0 ? Math.min(w, 1600) : 400;
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return NextResponse.json({ error: "Thiếu GOOGLE_PLACES_API_KEY" }, { status: 500 });

  const res = await fetch(
    `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${width}&skipHttpRedirect=true&key=${key}`,
  );
  if (!res.ok) return NextResponse.json({ error: "Không lấy được ảnh" }, { status: 502 });
  const { photoUri } = (await res.json()) as { photoUri?: string };
  if (!photoUri) return NextResponse.json({ error: "Không lấy được ảnh" }, { status: 502 });

  const out = NextResponse.redirect(photoUri, 307);
  out.headers.set("Cache-Control", "public, max-age=3600");
  return out;
}
