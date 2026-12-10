import { type NextRequest, NextResponse } from "next/server";
import { supabaseAnon } from "@/lib/supabase/server";
import { validateReview } from "@/lib/validation";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }
  const v = validateReview(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const { data, error } = await supabaseAnon()
    .from("reviews")
    .insert({ ...v.value, source: "student" })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
