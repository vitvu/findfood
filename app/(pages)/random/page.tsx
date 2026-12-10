"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { RestaurantSummary } from "@/lib/types";
import { getRestaurants } from "@/components/data";
import RatingPair from "@/components/RatingPair";
import Photo from "@/components/Photo";
import { formatDistance, formatPrice } from "@/components/format";
import { ArrowRight, Dices } from "lucide-react";

const BUDGETS = [undefined, 30000, 40000, 50000];

export default function RandomPage() {
  const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined);
  const [openNow, setOpenNow] = useState(true);
  const [pool, setPool] = useState<RestaurantSummary[]>([]);
  const [current, setCurrent] = useState<RestaurantSummary | null>(null);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    setCurrent(null);
    getRestaurants({ maxPrice, openNow: openNow || undefined }).then(setPool).catch(() => setPool([]));
  }, [maxPrice, openNow]);

  function spin() {
    if (!pool.length || spinning) return;
    setSpinning(true);
    let n = 0;
    const steps = 14 + Math.floor(Math.random() * 6);
    const tick = () => {
      setCurrent(pool[Math.floor(Math.random() * pool.length)]);
      if (++n < steps) setTimeout(tick, 50 + n * 12);
      else setSpinning(false);
    };
    tick();
  }

  const chip = (on: boolean) => `rounded-full px-3 py-1.5 text-caption font-medium ${on ? "bg-primary text-white" : "bg-white/70 text-secondary ring-1 ring-line"}`;

  return (
    <main className="mx-auto max-w-xl px-4 pb-16 pt-28 text-center">
      <h1 className="text-title font-bold tracking-tight">Không biết ăn gì? Quay đi!</h1>
      <p className="mt-1 text-body text-secondary">Chọn ngẫu nhiên trong {pool.length} quán phù hợp.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-1.5">
        {BUDGETS.map((b) => (
          <button key={b ?? "all"} type="button" className={chip(maxPrice === b)} onClick={() => setMaxPrice(b)}>
            {b == null ? "Mọi giá" : `≤ ${formatPrice(b)}`}
          </button>
        ))}
        <button type="button" className={chip(openNow)} onClick={() => setOpenNow(!openNow)}>Đang mở</button>
      </div>

      <div className="glass mt-8 rounded-panel p-6" data-testid="random-result">
        {current ? (
          <div key={spinning ? "spin" : current.id} className={`flex items-center gap-4 text-left ${spinning ? "opacity-70 blur-[0.5px]" : "animate-pop"}`}>
            <Photo photo={current.photo_url} name={current.name} cuisine={current.cuisine} w={200} className="size-24 shrink-0 rounded-card" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-section font-bold">{current.name}</div>
              <RatingPair r={current} />
              <div className="mt-1 text-caption">
                <span className="font-semibold text-primary">{current.avg_price_paid == null ? "Chưa có giá" : `~${formatPrice(current.avg_price_paid)}`}</span>
                <span className="text-secondary"> · {formatDistance(current.distance_m)}</span>
              </div>
              {!spinning && (
                <Link href={`/restaurants/${current.id}`} className="mt-2 inline-flex items-center gap-1 text-caption font-semibold text-primary hover:underline">Xem quán <ArrowRight className="size-3.5" /></Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid place-items-center py-8 text-primary" aria-hidden><Dices className="size-14" strokeWidth={1.5} /></div>
        )}
      </div>

      <button type="button" onClick={spin} disabled={!pool.length || spinning} data-testid="spin"
        className="mt-6 rounded-full bg-primary px-10 py-4 text-section font-semibold text-white shadow-[var(--shadow-glass)] transition hover:-translate-y-0.5 hover:bg-primary-strong active:scale-95 disabled:opacity-50">
        {spinning ? "Đang quay…" : current ? "Quay lại" : "Quay!"}
      </button>
      {!pool.length && <p className="mt-3 text-caption text-secondary">Không có quán nào với bộ lọc này.</p>}
    </main>
  );
}
