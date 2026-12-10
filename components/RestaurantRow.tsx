import Link from "next/link";
import type { RestaurantSummary } from "@/lib/types";
import RatingPair from "./RatingPair";
import TagChip from "./TagChip";
import Photo from "./Photo";
import { cuisineInfo, formatDistance, formatPrice } from "./format";

export default function RestaurantRow({ r, selected, onHover, onOpen, index = 0 }: { r: RestaurantSummary; selected?: boolean; onHover?: (id: string | null) => void; onOpen?: (id: string) => void; index?: number }) {
  const kind = cuisineInfo(r.cuisine).label;
  return (
    <Link
      href={`/restaurants/${r.id}`}
      data-testid="restaurant-row"
      onClick={onOpen ? (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); onOpen(r.id); } : undefined}
      onMouseEnter={() => onHover?.(r.id)}
      onMouseLeave={() => onHover?.(null)}
      style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
      className={`animate-fade-up flex gap-3 rounded-card p-3 transition duration-200 hover:-translate-y-0.5 ${selected ? "bg-white shadow-sm ring-1 ring-primary/30" : "hover:bg-white/70"}`}
    >
      <Photo photo={r.photo_url} name={r.name} cuisine={r.cuisine} w={160} className="size-20 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-body font-semibold">{r.name}</span>
          {kind && <span className="shrink-0 text-caption text-tertiary">{kind}</span>}
        </div>
        <RatingPair r={r} />
        <div className="mt-1 flex items-center gap-2 text-caption">
          <span className={r.avg_price_paid == null ? "text-tertiary" : "font-semibold text-primary"}>
            {r.avg_price_paid == null ? "Chưa có giá" : `~${formatPrice(r.avg_price_paid)}`}
          </span>
          <span className="text-tertiary">·</span>
          <span className="text-secondary">{formatDistance(r.distance_m)}</span>
          {r.open_now != null && (
            <>
              <span className="text-tertiary">·</span>
              <span className={r.open_now ? "text-success" : "text-danger"}>{r.open_now ? "Đang mở" : "Đã đóng"}</span>
            </>
          )}
        </div>
        {!!r.tags?.length && (
          <div className="mt-1.5 flex flex-wrap gap-1">{r.tags.slice(0, 3).map((t) => <TagChip key={t} slug={t} />)}</div>
        )}
      </div>
    </Link>
  );
}
