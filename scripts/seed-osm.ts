// Lấy quán quanh Greenwich HN từ OpenStreetMap (Overpass API, miễn phí, không cần key) → upsert vào Supabase.
// Chạy: npm run seed:osm   (cần SUPABASE_SERVICE_ROLE_KEY trong .env.local)
// Dữ liệu © OpenStreetMap contributors, ODbL — UI phải ghi nguồn.
import { supabaseAdmin } from "../lib/supabase/server";
import { SCHOOL } from "../lib/restaurants";
import { osmToRestaurant, type OsmElement } from "../lib/osm";

const RADIUS_M = 1000;
// overpass-api.de chặn mạng của nhóm → dùng mirror, thử lần lượt
const ENDPOINTS = [
  "https://overpass.osm.jp/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
];
const QUERY = `[out:json][timeout:50];
nwr["amenity"~"^(restaurant|cafe|fast_food|food_court)$"](around:${RADIUS_M},${SCHOOL.lat},${SCHOOL.lng});
out center tags;`;

async function fetchOsm(): Promise<OsmElement[]> {
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "findfood-student-project/1.0" },
        body: new URLSearchParams({ data: QUERY }),
      });
      const text = await res.text();
      if (res.ok && text.trimStart().startsWith("{")) return JSON.parse(text).elements as OsmElement[];
      console.warn(`${url}: ${res.status}, bỏ qua`);
    } catch (e) {
      console.warn(`${url}: ${(e as Error).message}, bỏ qua`);
    }
  }
  throw new Error("Không Overpass server nào trả dữ liệu");
}

async function main() {
  const rows = (await fetchOsm()).map(osmToRestaurant).filter((r) => r !== null);
  console.log(`OSM: ${rows.length} quán có tên`);
  const { error, count } = await supabaseAdmin()
    .from("restaurants")
    .upsert(rows, { onConflict: "osm_id", count: "exact" });
  if (error) throw error;
  console.log(`Đã upsert ${count ?? rows.length} quán. Nguồn: © OpenStreetMap contributors`);
}

main().catch((e) => { console.error(e); process.exit(1); });
