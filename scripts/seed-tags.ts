// Gắn tag sinh viên cho quán từ data/restaurant-tags.json.
// Chạy: npm run seed:tags   (cần SUPABASE_SERVICE_ROLE_KEY trong .env.local)
import { readFileSync } from "node:fs";
import { supabaseAdmin } from "../lib/supabase/server";
import { resolveTagRows, type TagMapping } from "../lib/tags";

async function main() {
  const file = process.argv[2] ?? "data/restaurant-tags.json";
  const raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  const mapping: TagMapping = Object.fromEntries(
    Object.entries(raw).filter(([k, v]) => !k.startsWith("_") && Array.isArray(v)),
  ) as TagMapping;

  const db = supabaseAdmin();
  const [{ data: rs, error: e1 }, { data: ts, error: e2 }] = await Promise.all([
    db.from("restaurants").select("id,name"),
    db.from("tags").select("id,slug"),
  ]);
  if (e1 || e2) throw e1 ?? e2;

  const { rows, unknownRestaurants, unknownTags } = resolveTagRows(mapping, rs!, ts!);
  for (const n of unknownRestaurants) console.warn(`Không thấy quán: "${n}"`);
  for (const t of unknownTags) console.warn(`Tag không tồn tại: "${t}"`);

  if (rows.length) {
    const { error } = await db.from("restaurant_tags").upsert(rows, { onConflict: "restaurant_id,tag_id" });
    if (error) throw error;
  }
  console.log(`Đã gắn ${rows.length} tag`);
}

main().catch((e) => { console.error(e); process.exit(1); });
