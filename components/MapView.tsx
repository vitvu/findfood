"use client";
import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { RestaurantSummary } from "@/lib/types";
import { SCHOOL } from "@/lib/restaurants";
import { formatPrice } from "./format";

// OpenFreeMap: tile vector miễn phí, không cần key, dữ liệu © OpenStreetMap.
const STYLE = "https://tiles.openfreemap.org/styles/positron";

function circle(lng: number, lat: number, radiusM: number, steps = 64) {
  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    const dLat = (radiusM / 111320) * Math.sin(a);
    const dLng = (radiusM / (111320 * Math.cos((lat * Math.PI) / 180))) * Math.cos(a);
    coords.push([lng + dLng, lat + dLat]);
  }
  return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [coords] } };
}

const PIN =
  "pin-in cursor-pointer select-none whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold shadow-[var(--shadow-pin)] ring-2 ring-white transition-transform";

interface Props {
  restaurants: RestaurantSummary[];
  selectedId?: string | null;
  /** Đổi giá trị → bản đồ lướt tới quán này. */
  focusId?: string | null;
  onSelect?: (id: string) => void;
  center?: { lat: number; lng: number };
  zoom?: number;
  interactive?: boolean;
  showRadius?: boolean;
}

export default function MapView({ restaurants, selectedId, focusId, onSelect, center = SCHOOL, zoom = 15, interactive = true, showRadius = true }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>>(new Map());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!box.current) return;
    const m = new maplibregl.Map({
      container: box.current, style: STYLE, center: [center.lng, center.lat], zoom,
      interactive, attributionControl: { compact: true },
    });
    if (interactive) m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    m.on("load", () => {
      if (!showRadius) return;
      m.addSource("radius", { type: "geojson", data: circle(SCHOOL.lng, SCHOOL.lat, 1000) });
      m.addLayer({ id: "radius-fill", type: "fill", source: "radius", paint: { "fill-color": "#ff6b1a", "fill-opacity": 0.05 } });
      m.addLayer({ id: "radius-line", type: "line", source: "radius", paint: { "line-color": "#ff6b1a", "line-opacity": 0.35, "line-width": 1.5, "line-dasharray": [2, 2] } });
    });
    const school = document.createElement("div");
    school.className = "rounded-full bg-label px-3 py-1.5 text-[12px] font-semibold text-white ring-2 ring-white shadow-[var(--shadow-pin)]";
    school.textContent = "🎓 Greenwich";
    new maplibregl.Marker({ element: school }).setLngLat([SCHOOL.lng, SCHOOL.lat]).addTo(m);
    map.current = m;
    const ms = markers.current;
    return () => { ms.clear(); m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Đồng bộ pin với danh sách quán
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const keep = new Set(restaurants.map((r) => r.id));
    for (const [id, { marker }] of markers.current) if (!keep.has(id)) { marker.remove(); markers.current.delete(id); }
    for (const r of restaurants) {
      if (markers.current.has(r.id)) continue;
      const el = document.createElement("div");
      el.dataset.testid = "map-pin";
      el.textContent = r.avg_price_paid == null ? "?" : formatPrice(r.avg_price_paid);
      el.title = r.name;
      el.addEventListener("click", (e) => { e.stopPropagation(); onSelectRef.current?.(r.id); });
      const marker = new maplibregl.Marker({ element: el }).setLngLat([r.lng, r.lat]).addTo(m);
      markers.current.set(r.id, { marker, el });
    }
  }, [restaurants]);

  // Tô pin đang chọn
  useEffect(() => {
    for (const [id, { el }] of markers.current) {
      const r = restaurants.find((x) => x.id === id);
      const noPrice = r?.avg_price_paid == null;
      const sel = id === selectedId;
      el.className = `${PIN} ${sel ? "!scale-125 bg-label text-white z-10" : noPrice ? "bg-white text-secondary" : "bg-primary text-white"}`;
    }
  }, [selectedId, restaurants]);

  useEffect(() => {
    const r = restaurants.find((x) => x.id === focusId);
    if (r && map.current) map.current.easeTo({ center: [r.lng, r.lat], duration: 500 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  return <div ref={box} className="size-full" data-testid="map" />;
}
