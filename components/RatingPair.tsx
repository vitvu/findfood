import type { RestaurantSummary } from "@/lib/types";
import { StarIcon } from "./icons";

/** Điểm Google (ghi nguồn Google Maps) đặt cạnh điểm sinh viên Greenwich. */
export default function RatingPair({ r, size = "sm" }: { r: RestaurantSummary; size?: "sm" | "lg" }) {
  if (size === "lg") {
    return (
      <div className={`grid gap-3 ${r.google_rating == null ? "grid-cols-1" : "grid-cols-2"}`}>
        {r.google_rating != null && <div className="glass-strong rounded-card p-4">
          <div className="text-caption text-secondary">Google</div>
          <div className="mt-1 text-title font-bold"><span className="inline-flex items-center gap-1">{r.google_rating ?? "–"}<StarIcon className="size-6 text-primary" /></span></div>
          <div className="mt-1 text-caption text-secondary">{r.google_ratings_total ?? 0} lượt · nguồn Google Maps</div>
        </div>}
        <div className="glass-strong rounded-card p-4">
          <div className="text-caption text-secondary">SV Greenwich</div>
          {r.student_rating == null ? (
            <div className="mt-2 text-body text-secondary">Chưa có đánh giá sinh viên</div>
          ) : (
            <>
              <div className="mt-1 text-title font-bold text-success"><span className="inline-flex items-center gap-1">{r.student_rating}<StarIcon className="size-6" /></span></div>
              <div className="mt-1 text-caption text-secondary">{r.student_review_count} review</div>
            </>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 text-caption">
      {r.google_rating != null && <span className="inline-flex items-center gap-1 text-secondary"><StarIcon className="size-3 text-tertiary" />{r.google_rating} <span className="text-tertiary">Google Maps</span></span>}
      {r.student_rating == null ? (
        <span className="text-tertiary">Chưa có đánh giá SV</span>
      ) : (
        <span className="inline-flex items-center gap-1 font-medium text-success"><StarIcon className="size-3" />{r.student_rating} SV Greenwich</span>
      )}
    </div>
  );
}
