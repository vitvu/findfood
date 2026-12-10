"use client";
import { useEffect, useRef, useState } from "react";
import { Layers, Map as MapIcon } from "lucide-react";
import * as maplibregl from "maplibre-gl";
import type { RestaurantSummary } from "@/lib/types";
import { SCHOOL } from "@/lib/restaurants";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cuisineInfo, formatPrice } from "./format";
import { CUISINE_ICONS } from "./icons";

/** SVG icon loại quán cho ghim (ghim là DOM thuần). Không rõ loại → đoán từ tên quán. */
function pinIcon(r: RestaurantSummary): string {
  let { kind } = cuisineInfo(r.cuisine);
  if (kind === "other") kind = cuisineInfo(r.name).kind;
  return renderToStaticMarkup(createElement(CUISINE_ICONS[kind], { size: 18, strokeWidth: 2.25, "aria-hidden": true }));
}

// MapLibre v6 chạy phần xử lý tile trong web worker (file riêng). Bundler không xuất file này,
// nên script "copy-map-worker" chép nó vào public/ và ta trỏ tới đó.
maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

// Icon mũ tốt nghiệp (lucide GraduationCap) cho pin trường — pin là DOM thuần nên dùng SVG chuỗi.
const CAP_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/></svg>';

// OpenFreeMap: tile vector miễn phí, không cần key, dữ liệu © OpenStreetMap.
const STYLE = "https://tiles.openfreemap.org/styles/positron";

// Màu bản đồ (MapLibre không đọc class Tailwind) — positron được tô lại sau "load" cho tươi hơn,
// vẫn nhạt để ghim cam và panel kính nổi bật. Xem mục "Màu bản đồ" trong DESIGN.md.
const MAP_COLORS = {
  land: "#F4F1EA",
  residential: "#EFEBE3",
  water: "#9CCBF0",
  waterLine: "#A9D3F5",
  waterLabel: "#3A6EA5",
  park: "#CDEBC5",
  wood: "#B9E0AE",
  building: "#ECE6DC",
  buildingOutline: "#DDD5C8",
  road: "#FFFFFF",
  roadCasing: "#E2DDD3",
  roadMinor: "#FFFFFF",
  label: "#4A4A4A",
  labelHalo: "#FFFFFF",
} as const;

/** Tô lại các layer của positron theo MAP_COLORS; layer không có thì bỏ qua. */
function recolorMap(m: maplibregl.Map) {
  const paint = (id: string, prop: Parameters<maplibregl.Map["setPaintProperty"]>[1], value: string | number) => {
    if (m.getLayer(id)) m.setPaintProperty(id, prop, value);
  };
  paint("background", "background-color", MAP_COLORS.land);
  paint("landuse_residential", "fill-color", MAP_COLORS.residential);
  paint("water", "fill-color", MAP_COLORS.water);
  paint("waterway", "line-color", MAP_COLORS.waterLine);
  paint("park", "fill-color", MAP_COLORS.park);
  paint("landcover_wood", "fill-color", MAP_COLORS.wood);
  paint("building", "fill-color", MAP_COLORS.building);
  paint("building", "fill-outline-color", MAP_COLORS.buildingOutline);
  paint("road_area_pier", "fill-color", MAP_COLORS.land);
  paint("road_pier", "line-color", MAP_COLORS.land);
  paint("highway_path", "line-color", MAP_COLORS.roadMinor);
  paint("highway_minor", "line-color", MAP_COLORS.roadMinor);
  paint("highway_minor", "line-opacity", 1);
  for (const id of ["highway_major_casing", "highway_motorway_casing", "highway_motorway_bridge_casing", "tunnel_motorway_casing"])
    paint(id, "line-color", MAP_COLORS.roadCasing);
  for (const id of ["highway_major_inner", "highway_motorway_inner", "highway_motorway_bridge_inner"])
    paint(id, "line-color", MAP_COLORS.road);
  for (const id of ["water_name_point_label", "water_name_line_label", "waterway_line_label"])
    paint(id, "text-color", MAP_COLORS.waterLabel);
  for (const l of m.getStyle().layers) {
    if (l.type !== "symbol" || l.id.startsWith("water")) continue;
    paint(l.id, "text-color", MAP_COLORS.label);
    paint(l.id, "text-halo-color", MAP_COLORS.labelHalo);
    paint(l.id, "text-halo-width", 1.5);
  }
  // positron không vẽ cỏ/sân/nghĩa trang → thêm layer xanh ngay dưới "water".
  if (!m.getLayer("green-extra")) {
    m.addLayer({
      id: "green-extra", type: "fill", source: "openmaptiles", "source-layer": "landcover",
      filter: ["match", ["get", "class"], ["grass", "farmland"], true, false],
      paint: { "fill-color": MAP_COLORS.park, "fill-opacity": 0.9 },
    }, "water");
    m.addLayer({
      id: "green-landuse", type: "fill", source: "openmaptiles", "source-layer": "landuse",
      filter: ["match", ["get", "class"], ["cemetery", "pitch", "stadium", "playground", "garden"], true, false],
      paint: { "fill-color": MAP_COLORS.park, "fill-opacity": 0.9 },
    }, "water");
  }
}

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
  "pin-in cursor-pointer select-none whitespace-nowrap flex items-center gap-1 rounded-full p-2 text-[13px] [&>span]:pr-1.5 font-semibold shadow-[var(--shadow-pin)] ring-2 ring-white transition-transform";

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
  // el = phần tử con để style; KHÔNG đổi className của phần tử gốc (MapLibre cần class maplibregl-marker).
  const markers = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>>(new Map());
  const [ready, setReady] = useState(false);
  const [satellite, setSatellite] = useState(false);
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
      recolorMap(m);
      // Ảnh vệ tinh Esri World Imagery (miễn phí, ghi nguồn). Chèn dưới lớp chữ đầu tiên để giữ tên đường.
      const firstLabel = m.getStyle().layers.find((l) => l.type === "symbol")?.id;
      m.addSource("satellite", {
        type: "raster", tileSize: 256, maxzoom: 19,
        tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
        attribution: "Ảnh vệ tinh © Esri, Maxar, Earthstar Geographics",
      });
      m.addLayer({ id: "satellite", type: "raster", source: "satellite", layout: { visibility: "none" } }, firstLabel);
      setReady(true);
      if (!showRadius) return;
      m.addSource("radius", { type: "geojson", data: circle(SCHOOL.lng, SCHOOL.lat, 1000) });
      m.addLayer({ id: "radius-fill", type: "fill", source: "radius", paint: { "fill-color": "#ff6b1a", "fill-opacity": 0.05 } });
      m.addLayer({ id: "radius-line", type: "line", source: "radius", paint: { "line-color": "#ff6b1a", "line-opacity": 0.35, "line-width": 1.5, "line-dasharray": [2, 2] } });
    });
    const school = document.createElement("div");
    school.className = "rounded-full bg-label px-3 py-1.5 text-[12px] font-semibold text-white ring-2 ring-white shadow-[var(--shadow-pin)]";
    school.classList.add("flex", "items-center", "gap-1.5");
    school.innerHTML = `${CAP_SVG}<span>Greenwich</span>`;
    new maplibregl.Marker({ element: school }).setLngLat([SCHOOL.lng, SCHOOL.lat]).addTo(m);
    map.current = m;
    const ms = markers.current;
    return () => { ms.clear(); m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Bật/tắt vệ tinh; chữ trên ảnh vệ tinh đổi sang trắng viền tối cho dễ đọc
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    m.setLayoutProperty("satellite", "visibility", satellite ? "visible" : "none");
    if (!satellite) { recolorMap(m); return; } // trả lại màu chữ bản đồ thường
    for (const l of m.getStyle().layers) {
      if (l.type !== "symbol" || !(l.layout && "text-field" in l.layout)) continue;
      m.setPaintProperty(l.id, "text-color", "#FFFFFF");
      m.setPaintProperty(l.id, "text-halo-color", "rgba(0,0,0,0.75)");
    }
  }, [satellite, ready]);

  // Đồng bộ pin với danh sách quán
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const keep = new Set(restaurants.map((r) => r.id));
    for (const [id, { marker }] of markers.current) if (!keep.has(id)) { marker.remove(); markers.current.delete(id); }
    for (const r of restaurants) {
      if (markers.current.has(r.id)) continue;
      const root = document.createElement("div");
      const el = document.createElement("div");
      root.appendChild(el);
      root.dataset.testid = "map-pin";
      el.innerHTML = pinIcon(r) + (r.avg_price_paid == null ? "" : `<span>${formatPrice(r.avg_price_paid)}</span>`);
      el.title = r.name;
      root.addEventListener("click", (e) => { e.stopPropagation(); onSelectRef.current?.(r.id); });
      const marker = new maplibregl.Marker({ element: root }).setLngLat([r.lng, r.lat]).addTo(m);
      markers.current.set(r.id, { marker, el });
    }
  }, [restaurants]);

  // Tô pin đang chọn
  useEffect(() => {
    for (const [id, { el }] of markers.current) {
      const r = restaurants.find((x) => x.id === id);
      const noPrice = r?.avg_price_paid == null;
      const sel = id === selectedId;
      el.parentElement!.style.zIndex = sel ? "10" : "";
      el.className = `${PIN} ${sel ? "scale-125 bg-label text-white" : noPrice ? "bg-white text-primary" : "bg-primary text-white"}`;
    }
  }, [selectedId, restaurants]);

  useEffect(() => {
    const r = restaurants.find((x) => x.id === focusId);
    if (r && map.current) map.current.easeTo({ center: [r.lng, r.lat], duration: 500 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  return (
    <div className="relative size-full">
      <div ref={box} className="size-full" data-testid="map" />
      {ready && interactive && (
        <button type="button" onClick={() => setSatellite(!satellite)} data-testid="map-mode"
          aria-label={satellite ? "Chuyển sang bản đồ" : "Chuyển sang vệ tinh"}
          className="glass-strong absolute bottom-28 right-2.5 flex items-center gap-1.5 rounded-full px-3 py-2 text-caption font-semibold transition hover:scale-105">
          {satellite ? <MapIcon className="size-4" /> : <Layers className="size-4" />}
          {satellite ? "Bản đồ" : "Vệ tinh"}
        </button>
      )}
    </div>
  );
}
