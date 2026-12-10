"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { RestaurantFilters, RestaurantSummary } from "@/lib/types";
import { getRestaurants } from "@/components/data";
import RestaurantRow from "@/components/RestaurantRow";
import RatingPair from "@/components/RatingPair";
import TagChip from "@/components/TagChip";
import Photo from "@/components/Photo";
import { formatDistance, formatPrice } from "@/components/format";
import { ArrowRight, MessageCircle, Search, X } from "lucide-react";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });

const PRICE_OPTS = [25000, 30000, 40000, 50000];
const DIST_OPTS = [300, 500, 1000];
const TAGS = ["wifi", "o-cam", "ngoi-hoc", "an-nhanh", "ship-truong"];

const chip = (on: boolean) =>
  `rounded-full px-3 py-1.5 text-caption font-medium transition ${on ? "bg-primary text-white" : "bg-white/70 text-secondary ring-1 ring-line hover:text-label"}`;

export default function ExplorePage() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [maxPrice, setMaxPrice] = useState<number | undefined>();
  const [maxDistance, setMaxDistance] = useState<number | undefined>();
  const [openNow, setOpenNow] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [list, setList] = useState<RestaurantSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => { const t = setTimeout(() => setDebouncedQ(q), 250); return () => clearTimeout(t); }, [q]);

  const filters: RestaurantFilters = useMemo(
    () => ({ q: debouncedQ || undefined, maxPrice, maxDistance, openNow: openNow || undefined, tags: tags.length ? tags : undefined }),
    [debouncedQ, maxPrice, maxDistance, openNow, tags],
  );

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getRestaurants(filters)
      .then((r) => { if (alive) { setList(r); setError(null); } })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [filters]);

  const toggleTag = (t: string) => setTags((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));
  const sel = list.find((r) => r.id === selected) ?? null;
  const hasFilter = !!(q || maxPrice || maxDistance || openNow || tags.length);

  return (
    <main className="fixed inset-0">
      <div className="absolute inset-0">
        <MapView restaurants={list} selectedId={hovered ?? selected} focusId={selected} onSelect={setSelected} />
      </div>

      {/* Panel trái */}
      <aside className="animate-slide-in-left glass absolute bottom-4 left-4 top-24 flex w-[420px] flex-col overflow-hidden rounded-panel">
        <div className="space-y-3 border-b border-line p-4">
          <div>
            <h1 className="text-section font-bold">Hôm nay ăn gì?</h1>
            <p className="text-caption text-secondary">Quán quanh Greenwich, giá thực tế do sinh viên nhập</p>
          </div>
          <label className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-2.5 ring-1 ring-line focus-within:ring-primary/50">
            <Search className="size-4 shrink-0 text-secondary" aria-hidden />
            <input
              data-testid="search-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm quán, món… (vd: cơm rang)"
              className="w-full bg-transparent text-body outline-none placeholder:text-tertiary"
            />
          </label>
          <div className="flex flex-wrap gap-1.5" data-testid="price-filters">
            {PRICE_OPTS.map((p) => (
              <button key={p} type="button" className={chip(maxPrice === p)} aria-pressed={maxPrice === p}
                onClick={() => setMaxPrice(maxPrice === p ? undefined : p)}>≤ {formatPrice(p)}</button>
            ))}
            {DIST_OPTS.map((d) => (
              <button key={d} type="button" className={chip(maxDistance === d)} aria-pressed={maxDistance === d}
                onClick={() => setMaxDistance(maxDistance === d ? undefined : d)}>≤ {formatDistance(d)}</button>
            ))}
            <button type="button" data-testid="filter-open-now" className={chip(openNow)} aria-pressed={openNow} onClick={() => setOpenNow(!openNow)}>Đang mở</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TAGS.map((t) => <TagChip key={t} slug={t} active={tags.includes(t)} onClick={() => toggleTag(t)} />)}
          </div>
        </div>

        <div className="flex items-center justify-between px-5 pb-1 pt-3">
          <span className="text-caption font-semibold text-secondary" data-testid="result-count">
            {loading ? "Đang tải…" : `${list.length} quán gần Greenwich`}
          </span>
          {hasFilter && (
            <button type="button" className="text-caption font-medium text-primary hover:underline"
              onClick={() => { setQ(""); setMaxPrice(undefined); setMaxDistance(undefined); setOpenNow(false); setTags([]); }}>
              Xoá lọc
            </button>
          )}
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
          {error && <p className="m-3 rounded-card bg-danger/10 p-3 text-caption text-danger">Không tải được danh sách: {error}</p>}
          {!loading && !error && list.length === 0 && (
            <p className="m-3 text-center text-body text-secondary">Không có quán nào khớp. Thử nới bộ lọc nhé.</p>
          )}
          {loading && list.length === 0 && Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex gap-3 p-3"><div className="skeleton size-20 rounded-xl" /><div className="flex-1 space-y-2 pt-1"><div className="skeleton h-4 w-2/3 rounded" /><div className="skeleton h-3 w-1/2 rounded" /><div className="skeleton h-3 w-1/3 rounded" /></div></div>
          ))}
          {list.map((r, i) => (
            <RestaurantRow key={r.id} r={r} index={i} selected={r.id === selected} onHover={setHovered} />
          ))}
        </div>
      </aside>

      {/* Card quán đang chọn trên bản đồ */}
      {sel && (
        <div key={sel.id} className="animate-pop glass-strong absolute bottom-6 left-[460px] flex w-[380px] gap-3 rounded-panel p-3" data-testid="selected-card">
          <Photo photo={sel.photo_url} name={sel.name} cuisine={sel.cuisine} w={200} className="size-24 shrink-0 rounded-card" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="truncate text-body font-semibold">{sel.name}</div>
              <button type="button" aria-label="Đóng" className="text-tertiary hover:text-label" onClick={() => setSelected(null)}><X className="size-4" /></button>
            </div>
            <RatingPair r={sel} />
            <div className="mt-1 text-caption">
              <span className="font-semibold text-primary">{sel.avg_price_paid == null ? "Chưa có giá" : `~${formatPrice(sel.avg_price_paid)}`}</span>
              <span className="text-secondary"> · {formatDistance(sel.distance_m)}</span>
            </div>
            <Link href={`/restaurants/${sel.id}`} className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-1.5 text-caption font-semibold text-white hover:bg-primary-strong">
              Xem quán <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      )}

      <Link href="/chat" className="animate-fade-in glass absolute right-4 top-24 flex items-center gap-2 transition hover:scale-[1.03] rounded-full px-4 py-2.5 text-body font-medium hover:bg-white/90">
        <MessageCircle className="size-4 text-primary" />Còn 25k, 4 đứa? <span className="inline-flex items-center gap-1 text-primary">Hỏi chatbot <ArrowRight className="size-4" /></span>
      </Link>
    </main>
  );
}
