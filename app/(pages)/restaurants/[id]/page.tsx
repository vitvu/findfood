"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { getRestaurant, type RestaurantDetail } from "@/components/data";
import RatingPair from "@/components/RatingPair";
import TagChip from "@/components/TagChip";
import Photo from "@/components/Photo";
import ReviewItem from "@/components/ReviewItem";
import { formatDistance, formatPriceLong } from "@/components/format";
import { ArrowLeft, ExternalLink, PenLine, Phone } from "lucide-react";
import { photoSrc } from "@/components/format";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const [r, setR] = useState<RestaurantDetail | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"student" | "google">("student");

  useEffect(() => { getRestaurant(id).then(setR).catch((e: Error) => setError(e.message)); }, [id]);

  if (error) return <Shell><p className="text-danger">Lỗi: {error}</p></Shell>;
  if (r === undefined) return <Shell><div className="skeleton h-96 rounded-panel" /></Shell>;
  if (r === null) return <Shell><p className="text-body">Không tìm thấy quán. <Link href="/" className="text-primary">Về trang chủ</Link></p></Shell>;

  const reviews = r.reviews.filter((x) => x.source === tab);
  const gmaps = `https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}`;

  return (
    <Shell>
      <Link href="/" className="mb-4 inline-flex items-center gap-1 text-body text-secondary hover:text-label"><ArrowLeft className="size-4" />Khám phá</Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="animate-fade-up glass overflow-hidden rounded-panel">
          <Photo photo={r.photo_url} name={r.name} cuisine={r.cuisine} w={1200} className="h-72 w-full" />
          {!!r.photos && r.photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto px-6 pt-4" data-testid="photo-strip">
              {r.photos.slice(1, 6).map((u, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={u} src={photoSrc(u, 320)!} alt={`${r.name} ${i + 2}`} loading="lazy"
                  className="animate-fade-up h-24 w-32 shrink-0 rounded-card object-cover" style={{ animationDelay: `${i * 50}ms` }} />
              ))}
            </div>
          )}
          <div className="space-y-5 p-6">
            <div>
              <h1 className="text-title font-bold tracking-tight" data-testid="restaurant-name">{r.name}</h1>
              <p className="mt-1 text-body text-secondary">{r.address}</p>
              <p className="mt-1 text-body">
                <span className="text-secondary">{formatDistance(r.distance_m)} từ trường</span>
                {r.open_now != null && <span className={r.open_now ? "text-success" : "text-danger"}> · {r.open_now ? "Đang mở" : "Đã đóng"}</span>}
              </p>
              {r.phone && (
                <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="mt-1 inline-flex items-center gap-1.5 text-body text-primary hover:underline">
                  <Phone className="size-4" />{r.phone}
                </a>
              )}
            </div>
            <RatingPair r={r} size="lg" />
            <div className="rounded-card bg-primary-soft p-4">
              <div className="text-caption text-secondary">Giá thực tế / suất</div>
              <div className="text-section font-bold text-primary" data-testid="avg-price">
                {r.avg_price_paid == null ? "Chưa có giá" : `~${formatPriceLong(r.avg_price_paid)}`}
              </div>
              <div className="text-caption text-secondary">
                do sinh viên nhập khi viết review{r.price_text ? ` · Google Maps: ${r.price_text}` : ""}
              </div>
            </div>
            {r.tags.length > 0 && <div className="flex flex-wrap gap-2">{r.tags.map((t) => <TagChip key={t} slug={t} />)}</div>}

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-section font-semibold">Review</h2>
                <div className="flex rounded-full bg-black/5 p-1 text-caption font-medium" role="tablist">
                  {(["student", "google"] as const).map((t) => (
                    <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)}
                      className={`rounded-full px-4 py-1.5 transition ${tab === t ? "bg-white shadow-sm" : "text-secondary"}`}>
                      {t === "student" ? `Sinh viên (${r.student_review_count})` : "Google Maps"}
                    </button>
                  ))}
                </div>
              </div>
              {reviews.length === 0 ? (
                <p className="rounded-card bg-white/60 p-6 text-center text-body text-secondary">
                  {tab === "student" ? "Chưa có review sinh viên. Hãy là người đầu tiên!" : "Chưa có review từ Google Maps."}
                </p>
              ) : (
                <ul className="divide-y divide-line" data-testid="review-list">{reviews.map((x, i) => <ReviewItem key={x.id} review={x} index={i} />)}</ul>
              )}
              {tab === "google" && reviews.length > 0 && <p className="mt-2 text-caption text-tertiary">Nguồn: Google Maps</p>}
            </div>
          </div>
        </section>

        <aside className="animate-fade-up space-y-4 [animation-delay:120ms] lg:sticky lg:top-24 lg:self-start">
          <Link href={`/restaurants/${r.id}/review`} data-testid="write-review"
            className="flex items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-center text-body font-semibold text-white shadow-[var(--shadow-glass)] transition hover:-translate-y-0.5 hover:bg-primary-strong active:scale-[0.98]">
            <PenLine className="size-5" />Viết review
          </Link>
          <div className="glass overflow-hidden rounded-panel">
            <div className="h-64"><MapView restaurants={[r]} selectedId={r.id} center={r} zoom={16} showRadius={false} /></div>
            <a href={gmaps} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 p-4 text-body font-medium text-primary hover:bg-white/60">
              Chỉ đường trên Google Maps <ExternalLink className="size-4" />
            </a>
          </div>
        </aside>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-6xl px-4 pb-16 pt-24">{children}</main>;
}
