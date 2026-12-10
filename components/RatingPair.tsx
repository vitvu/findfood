import type { RestaurantSummary } from "@/lib/types";

/** Điểm Google (ghi nguồn Google Maps) đặt cạnh điểm sinh viên Greenwich. */
export default function RatingPair({ r, size = "sm" }: { r: RestaurantSummary; size?: "sm" | "lg" }) {
  if (size === "lg") {
    return (
      <div className={`grid gap-3 ${r.google_rating == null ? "grid-cols-1" : "grid-cols-2"}`}>
        {r.google_rating != null && <div className="glass-strong rounded-card p-4">
          <div className="text-caption text-secondary">Google</div>
          <div className="mt-1 text-title font-bold">{r.google_rating ?? "–"}<span className="ml-1 text-section text-primary">★</span></div>
          <div className="mt-1 text-caption text-secondary">{r.google_ratings_total ?? 0} lượt · nguồn Google Maps</div>
        </div>}
        <div className="glass-strong rounded-card p-4">
          <div className="text-caption text-secondary">SV Greenwich</div>
          {r.student_rating == null ? (
            <div className="mt-2 text-body text-secondary">Chưa có đánh giá sinh viên</div>
          ) : (
            <>
              <div className="mt-1 text-title font-bold text-success">{r.student_rating}<span className="ml-1 text-section">★</span></div>
              <div className="mt-1 text-caption text-secondary">{r.student_review_count} review</div>
            </>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 text-caption">
      {r.google_rating != null && <span className="text-secondary">★ {r.google_rating} <span className="text-tertiary">Google Maps</span></span>}
      {r.student_rating == null ? (
        <span className="text-tertiary">Chưa có đánh giá SV</span>
      ) : (
        <span className="font-medium text-success">★ {r.student_rating} SV Greenwich</span>
      )}
    </div>
  );
}
