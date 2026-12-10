"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getRestaurant, postReview, type RestaurantDetail } from "@/components/data";
import { formatPrice } from "@/components/format";
import { ArrowLeft, Star } from "lucide-react";

const QUICK_PRICES = [20000, 25000, 30000, 40000, 50000];

export default function WriteReviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [r, setR] = useState<RestaurantDetail | null>(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [price, setPrice] = useState("");
  const [comment, setComment] = useState("");
  const [author, setAuthor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => { getRestaurant(id).then(setR).catch(() => setR(null)); }, [id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) return setError("Vui lòng chọn số sao");
    const p = price.trim() === "" ? undefined : Number(price);
    if (p != null && (!Number.isInteger(p) || p < 0 || p > 2_000_000)) return setError("Giá phải là số nguyên từ 0 đến 2.000.000đ");
    setError(null);
    setSending(true);
    try {
      await postReview({ restaurant_id: id, rating, comment: comment.trim() || undefined, price_paid: p, author_name: author.trim() || undefined });
      setDone(true);
      setTimeout(() => router.push(`/restaurants/${id}`), 900);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  const shown = hover || rating;
  return (
    <main className="mx-auto max-w-xl px-4 pb-16 pt-24">
      <Link href={`/restaurants/${id}`} className="mb-4 inline-flex items-center gap-1 text-body text-secondary hover:text-label"><ArrowLeft className="size-4" />{r?.name ?? "Quay lại"}</Link>
      <form onSubmit={submit} className="animate-fade-up glass space-y-6 rounded-panel p-6" data-testid="review-form">
        <div>
          <h1 className="text-title font-bold tracking-tight">Viết review</h1>
          {r && <p className="text-body text-secondary">{r.name}</p>}
        </div>

        <fieldset>
          <legend className="mb-2 text-body font-semibold">Bạn chấm mấy sao? <span className="text-danger">*</span></legend>
          <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" data-testid={`star-${n}`} aria-label={`${n} sao`} aria-pressed={rating === n}
                onMouseEnter={() => setHover(n)} onClick={() => { setRating(n); setError(null); }}
                className={`transition hover:scale-110 active:scale-95 ${n <= shown ? "text-primary" : "text-black/10"}`}><Star className="size-10" fill="currentColor" strokeWidth={0} /></button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="price" className="mb-2 block text-body font-semibold">Giá bạn đã trả (VND / suất)</label>
          <input id="price" data-testid="price-input" inputMode="numeric" value={price} placeholder="vd: 30000"
            onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))}
            className="w-full rounded-card bg-white/80 px-4 py-3 text-body outline-none ring-1 ring-line focus:ring-primary/50" />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_PRICES.map((p) => (
              <button key={p} type="button" onClick={() => setPrice(String(p))}
                className={`rounded-full px-3 py-1 text-caption font-medium ${price === String(p) ? "bg-primary text-white" : "bg-white/70 text-secondary ring-1 ring-line"}`}>
                {formatPrice(p)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="comment" className="mb-2 block text-body font-semibold">Nhận xét</label>
          <textarea id="comment" data-testid="comment-input" rows={4} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)}
            placeholder="Món nào ngon, có chỗ ngồi học không, ra món nhanh không…"
            className="w-full resize-none rounded-card bg-white/80 px-4 py-3 text-body outline-none ring-1 ring-line focus:ring-primary/50" />
          <div className="text-right text-caption text-tertiary">{comment.length}/1000</div>
        </div>

        <div>
          <label htmlFor="author" className="mb-2 block text-body font-semibold">Tên hiển thị</label>
          <input id="author" maxLength={60} value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Sinh viên Greenwich"
            className="w-full rounded-card bg-white/80 px-4 py-3 text-body outline-none ring-1 ring-line focus:ring-primary/50" />
        </div>

        {error && <p className="animate-fade-in rounded-card bg-danger/10 p-3 text-caption text-danger" role="alert">{error}</p>}
        {done && <p className="animate-pop rounded-card bg-success-soft p-3 text-caption text-success" role="status">Đã gửi review, cảm ơn bạn!</p>}

        <button type="submit" disabled={sending || done} data-testid="submit-review"
          className="w-full rounded-full bg-primary py-3.5 text-body font-semibold text-white transition hover:bg-primary-strong active:scale-[0.98] disabled:opacity-60">
          {sending ? "Đang gửi…" : "Gửi review"}
        </button>
      </form>
    </main>
  );
}
