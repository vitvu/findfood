import { cuisineInfo, photoSrc } from "./format";

/** Ảnh quán qua /api/photo. Không có ảnh (quán từ OSM) → ô biểu tượng loại món. */
export default function Photo({ photo, name, cuisine, w = 400, className = "" }: {
  photo: string | null; name: string; cuisine?: string | null; w?: number; className?: string;
}) {
  const src = photoSrc(photo, w);
  if (!src) {
    const { icon } = cuisineInfo(cuisine);
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-primary-soft to-white ${className}`} aria-hidden title={name}>
        <span className="text-[min(2.5rem,40cqw)] drop-shadow-sm">{icon}</span>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} loading="lazy" className={`object-cover ${className}`} />;
}
