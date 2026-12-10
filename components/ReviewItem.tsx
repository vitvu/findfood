import type { Review } from "@/lib/types";
import { formatDate, formatPrice } from "./format";

export default function ReviewItem({ review: r, index = 0 }: { review: Review; index?: number }) {
  return (
    <li className="animate-fade-up py-4" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <div className="flex items-center gap-3">
        <div className="grid size-9 place-items-center rounded-full bg-black/5 text-caption font-semibold text-secondary">
          {r.author_name.trim().charAt(0).toUpperCase()}
        </div>
        <div className="flex-1">
          <div className="text-body font-medium">{r.author_name}</div>
          <div className="text-caption text-secondary">
            <span className="text-primary" aria-label={`${r.rating} sao`}>{"★".repeat(r.rating)}<span className="text-tertiary">{"★".repeat(5 - r.rating)}</span></span>
            {" · "}{formatDate(r.created_at)}
          </div>
        </div>
        {r.price_paid != null && (
          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-caption font-semibold text-primary">{formatPrice(r.price_paid)}</span>
        )}
      </div>
      {r.comment && <p className="mt-2 pl-12 text-body">{r.comment}</p>}
    </li>
  );
}
