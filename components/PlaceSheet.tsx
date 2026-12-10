"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, MapPin, Navigation, PenLine, Phone, X } from "lucide-react";
import type { RestaurantSummary } from "@/lib/types";
import { getRestaurant, type RestaurantDetail } from "./data";
import { cuisineInfo, formatDistance, formatPriceLong, photoSrc } from "./format";
import { Stars, StarIcon } from "./icons";
import Photo from "./Photo";
import TagChip from "./TagChip";
import ReviewItem from "./ReviewItem";

/** Panel chi tiết quán kiểu Google Maps, mở ngay trên trang Khám phá khi bấm ghim/quán. */
export default function PlaceSheet({ summary, onClose }: { summary: RestaurantSummary; onClose: () => void }) {
  const [r, setR] = useState<RestaurantDetail | null>(null);
  const [idx, setIdx] = useState(0);
  const [tab, setTab] = useState<"student" | "google">("google");

  useEffect(() => {
    let alive = true;
    setR(null); setIdx(0);
    getRestaurant(summary.id).then((d) => {
      if (!alive) return;
      setR(d);
      if (d && d.student_review_count > 0) setTab("student");
    }).catch(() => alive && setR(null));
    return () => { alive = false; };
  }, [summary.id]);

  const cur = r ?? summary;
  const photos = [cur.photo_url, ...(cur.photos ?? [])].filter((u, i, a): u is string => !!u && a.indexOf(u) === i);
  const kind = cuisineInfo(cur.cuisine).label;
  const reviews = (r?.reviews ?? []).filter((x) => x.source === tab);
  const dirs = `https://www.google.com/maps/dir/?api=1&destination=${cur.lat},${cur.lng}`;

  return (
    <div className="flex h-full flex-col" data-testid="place-sheet">
      {/* Ảnh */}
      <div className="relative h-56 shrink-0 overflow-hidden bg-primary-soft">
        {photos.length ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={photos[idx]} src={photoSrc(photos[idx], 800)!} alt={cur.name} className="animate-fade-in size-full object-cover" />
        ) : (
          <Photo photo={null} name={cur.name} cuisine={cur.cuisine} className="size-full" />
        )}
        <div className="absolute inset-x-0 top-0 flex justify-between p-3">
          <button type="button" onClick={onClose} aria-label="Quay lại danh sách" className="glass-strong grid size-9 place-items-center rounded-full hover:scale-105">
            <ArrowLeft className="size-4" />
          </button>
          <button type="button" onClick={onClose} aria-label="Đóng" className="glass-strong grid size-9 place-items-center rounded-full hover:scale-105">
            <X className="size-4" />
          </button>
        </div>
        {photos.length > 1 && (
          <>
            <button type="button" aria-label="Ảnh trước" onClick={() => setIdx((idx - 1 + photos.length) % photos.length)}
              className="glass-strong absolute left-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full"><ChevronLeft className="size-4" /></button>
            <button type="button" aria-label="Ảnh sau" onClick={() => setIdx((idx + 1) % photos.length)}
              className="glass-strong absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full"><ChevronRight className="size-4" /></button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2 py-0.5 text-caption text-white">{idx + 1}/{photos.length}</span>
          </>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="animate-fade-up space-y-3 p-5">
          <div>
            <h2 className="text-section font-bold leading-tight" data-testid="sheet-name">{cur.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-caption text-secondary">
              {cur.google_rating != null && (
                <span className="inline-flex items-center gap-1">
                  <b className="text-label">{cur.google_rating}</b><Stars value={Math.round(cur.google_rating)} className="size-3" />
                  <span>({cur.google_ratings_total ?? 0})</span>
                </span>
              )}
              {kind && <span>· {kind}</span>}
              {cur.price_text && <span>· {cur.price_text}</span>}
            </div>
            {cur.student_rating != null && (
              <div className="mt-1 inline-flex items-center gap-1 text-caption font-medium text-success">
                <StarIcon className="size-3" />{cur.student_rating} SV Greenwich ({cur.student_review_count})
              </div>
            )}
          </div>

          {/* Nút hành động kiểu Google Maps */}
          <div className="grid grid-cols-4 gap-2 border-y border-line py-3 text-caption">
            {[
              { href: dirs, label: "Chỉ đường", Icon: Navigation, ext: true, primary: true },
              { href: `/restaurants/${cur.id}/review`, label: "Viết review", Icon: PenLine },
              ...(cur.phone ? [{ href: `tel:${cur.phone.replace(/\s/g, "")}`, label: "Gọi", Icon: Phone, ext: true }] : []),
              { href: `/restaurants/${cur.id}`, label: "Trang quán", Icon: ExternalLink },
            ].map(({ href, label, Icon, ext, primary }) => {
              const inner = (
                <>
                  <span className={`grid size-10 place-items-center rounded-full transition group-hover:scale-105 ${primary ? "bg-primary text-white" : "bg-primary-soft text-primary"}`}><Icon className="size-4" /></span>
                  <span className="text-secondary group-hover:text-label">{label}</span>
                </>
              );
              const cls = "group flex flex-col items-center gap-1";
              return ext
                ? <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={cls}>{inner}</a>
                : <Link key={label} href={href} className={cls}>{inner}</Link>;
            })}
          </div>

          <ul className="space-y-2.5 text-body">
            {cur.address && <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" /><span>{cur.address}</span></li>}
            <li className="flex gap-3"><Navigation className="mt-0.5 size-4 shrink-0 text-primary" /><span>{formatDistance(cur.distance_m)} từ trường{cur.open_now != null && <span className={cur.open_now ? "text-success" : "text-danger"}> · {cur.open_now ? "Đang mở" : "Đã đóng"}</span>}</span></li>
            {cur.phone && <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-primary" /><a href={`tel:${cur.phone.replace(/\s/g, "")}`} className="hover:underline">{cur.phone}</a></li>}
          </ul>

          <div className="rounded-card bg-primary-soft p-3">
            <div className="text-caption text-secondary">Giá thực tế / suất (sinh viên nhập)</div>
            <div className="text-body font-bold text-primary">{cur.avg_price_paid == null ? "Chưa có giá" : `~${formatPriceLong(cur.avg_price_paid)}`}</div>
          </div>

          {!!cur.tags?.length && <div className="flex flex-wrap gap-1.5">{cur.tags.map((t) => <TagChip key={t} slug={t} />)}</div>}

          {photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {photos.map((u, i) => (
                <button key={u} type="button" onClick={() => setIdx(i)} className={`shrink-0 overflow-hidden rounded-xl ring-2 transition ${i === idx ? "ring-primary" : "ring-transparent hover:ring-primary/40"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoSrc(u, 200)!} alt="" loading="lazy" className="h-16 w-20 object-cover" />
                </button>
              ))}
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-body font-semibold">Đánh giá</h3>
              <div className="flex rounded-full bg-black/5 p-0.5 text-caption font-medium" role="tablist">
                {(["student", "google"] as const).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)}
                    className={`rounded-full px-3 py-1 transition ${tab === t ? "bg-white shadow-sm" : "text-secondary"}`}>
                    {t === "student" ? "Sinh viên" : "Google Maps"}
                  </button>
                ))}
              </div>
            </div>
            {!r ? (
              <div className="space-y-2 pt-2">{[0, 1].map((i) => <div key={i} className="skeleton h-14 rounded-card" />)}</div>
            ) : reviews.length === 0 ? (
              <p className="py-4 text-center text-caption text-secondary">{tab === "student" ? "Chưa có review sinh viên." : "Chưa có đánh giá từ Google Maps."}</p>
            ) : (
              <ul className="divide-y divide-line">{reviews.map((x, i) => <ReviewItem key={x.id} review={x} index={i} />)}</ul>
            )}
            {tab === "google" && reviews.length > 0 && <p className="text-caption text-tertiary">Nguồn: Google Maps</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
