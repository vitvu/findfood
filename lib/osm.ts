import type { OpeningPeriod } from "./types";

export interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

// OSM: Mo..Su; Google/DB: 0 = Chủ nhật … 6 = Thứ bảy
const DAYS: Record<string, number> = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
const ORDER = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const TIME = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/;

function parseDays(spec: string): number[] | null {
  const out: number[] = [];
  for (const part of spec.split(",")) {
    const [a, b] = part.trim().split("-");
    if (!(a in DAYS) || (b !== undefined && !(b in DAYS))) return null;
    if (b === undefined) { out.push(DAYS[a]); continue; }
    let i = ORDER.indexOf(a);
    const end = ORDER.indexOf(b);
    for (;;) { out.push(DAYS[ORDER[i]]); if (i === end) break; i = (i + 1) % 7; }
  }
  return out;
}

/**
 * Chuyển opening_hours của OSM sang dạng periods (giống Google).
 * Chỉ hỗ trợ dạng phổ biến: "24/7", "HH:MM-HH:MM", "Mo-Fr 07:00-22:00; Sa,Su 08:00-23:00",
 * nhiều khung giờ cách bằng dấu phẩy. Dạng khác → null (coi như không rõ giờ).
 */
export function parseOsmHours(raw: string | undefined): { periods: OpeningPeriod[] } | null {
  const s = raw?.trim();
  if (!s) return null;
  if (s === "24/7") return { periods: [{ open: { day: 0, hour: 0, minute: 0 } }] };

  const periods: OpeningPeriod[] = [];
  for (const rule of s.split(";").map((r) => r.trim()).filter(Boolean)) {
    const m = rule.match(/^([A-Za-z,\-\s]+?)\s+(\d.*)$/);
    const days = m ? parseDays(m[1]) : [0, 1, 2, 3, 4, 5, 6];
    const times = m ? m[2] : rule;
    if (!days) return null;
    for (const range of times.split(",")) {
      const t = range.trim().match(TIME);
      if (!t) return null;
      const [oh, om, ch, cm] = t.slice(1).map(Number);
      if (oh > 24 || ch > 24 || om > 59 || cm > 59) return null;
      for (const d of days) {
        const overnight = ch * 60 + cm <= oh * 60 + om;
        periods.push({
          open: { day: d, hour: oh, minute: om },
          close: { day: overnight ? (d + 1) % 7 : d, hour: ch, minute: cm },
        });
      }
    }
  }
  return periods.length ? { periods } : null;
}

/** Element Overpass → dòng bảng restaurants. null nếu thiếu tên hoặc toạ độ. */
export function osmToRestaurant(e: OsmElement) {
  const t = e.tags ?? {};
  const lat = e.lat ?? e.center?.lat;
  const lng = e.lon ?? e.center?.lon;
  if (!t.name || lat == null || lng == null) return null;
  const address = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ") || null;
  return {
    osm_id: `${e.type}/${e.id}`,
    google_place_id: null,
    name: t.name,
    address,
    lat,
    lng,
    photo_url: null,
    google_rating: null,
    google_ratings_total: 0,
    price_level: null,
    cuisine: t.cuisine ?? null,
    opening_hours: parseOsmHours(t.opening_hours),
    data_source: "osm" as const,
  };
}
