import Link from "next/link";
import { MapPin, Navigation } from "lucide-react";
import type { ChatSuggestion } from "@/lib/ai/types";
import { cuisineInfo, formatDistance, formatPrice } from "./format";
import { StarIcon } from "./icons";
import Photo from "./Photo";

/** Card quán trong chatbot: ảnh, điểm, giá, khoảng cách, lý do, nút xem trên bản đồ / chỉ đường. */
export default function ChatPlaceCard({ s, index = 0 }: { s: ChatSuggestion; index?: number }) {
  const kind = cuisineInfo(s.cuisine).label;
  return (
    <div data-testid="chat-suggestion" style={{ animationDelay: `${index * 80}ms` }}
      className="animate-pop group flex overflow-hidden rounded-card bg-white/95 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-glass)] hover:ring-primary/40">
      <Link href={`/?place=${s.restaurant_id}`} className="relative w-28 shrink-0">
        <Photo photo={s.photo_url ?? null} name={s.name} cuisine={s.cuisine} w={300} className="size-full min-h-32" />
        {s.open_now != null && (
          <span className={`absolute left-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-white ${s.open_now ? "bg-success" : "bg-danger"}`}>
            {s.open_now ? "Đang mở" : "Đã đóng"}
          </span>
        )}
      </Link>
      <div className="min-w-0 flex-1 p-3">
        <Link href={`/?place=${s.restaurant_id}`} className="block truncate text-body font-semibold hover:text-primary">{s.name}</Link>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-caption text-secondary">
          {s.google_rating != null && (
            <span className="inline-flex items-center gap-0.5"><StarIcon className="size-3 text-primary" />{s.google_rating}
              {s.google_ratings_total ? <span className="text-tertiary">({s.google_ratings_total})</span> : null}</span>
          )}
          {s.student_rating != null && <span className="inline-flex items-center gap-0.5 text-success"><StarIcon className="size-3" />{s.student_rating} SV</span>}
          {kind && <span className="truncate">{kind}</span>}
        </div>
        <div className="mt-0.5 text-caption">
          <span className={s.avg_price_paid == null ? "text-tertiary" : "font-semibold text-primary"}>
            {s.avg_price_paid == null ? "Chưa có giá SV" : `~${formatPrice(s.avg_price_paid)}`}
          </span>
          <span className="text-secondary"> · {formatDistance(s.distance_m)}</span>
        </div>
        <p className="mt-1 line-clamp-2 text-caption text-label">{s.reason}</p>
        <div className="mt-2 flex gap-1.5">
          <Link href={`/?place=${s.restaurant_id}`} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-caption font-semibold text-white hover:bg-primary-strong">
            <MapPin className="size-3.5" />Xem quán
          </Link>
          {s.lat != null && s.lng != null && (
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-caption font-semibold text-primary hover:bg-primary/15">
              <Navigation className="size-3.5" />Chỉ đường
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
