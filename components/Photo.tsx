import { photoSrc } from "./format";

/** Ảnh quán qua /api/photo (key Google ở server). Không có ảnh → ô chữ cái đầu. */
export default function Photo({ photo, name, w = 400, className = "" }: { photo: string | null; name: string; w?: number; className?: string }) {
  const src = photoSrc(photo, w);
  if (!src) {
    return (
      <div className={`grid place-items-center bg-primary-soft text-section font-bold text-primary ${className}`} aria-hidden>
        {name.trim().charAt(0).toUpperCase()}
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} loading="lazy" className={`object-cover ${className}`} />;
}
