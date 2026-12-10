import { cuisineInfo, photoSrc } from "./format";
import { CUISINE_ICONS } from "./icons";

/** Ảnh quán qua /api/photo. Không có ảnh (quán từ OSM) → ô biểu tượng loại món. */
export default function Photo({ photo, name, cuisine, w = 400, className = "" }: {
  photo: string | null; name: string; cuisine?: string | null; w?: number; className?: string;
}) {
  const src = photoSrc(photo, w);
  if (!src) {
    let { kind } = cuisineInfo(cuisine);
    if (kind === "other") kind = cuisineInfo(name).kind; // chưa rõ loại → đoán từ tên quán
    const Icon = CUISINE_ICONS[kind];
    return (
      <div className={`@container grid place-items-center bg-gradient-to-br from-primary-soft to-white text-primary ${className}`} aria-hidden title={name}>
        <Icon className="size-[38cqw] max-h-16 max-w-16" strokeWidth={1.5} />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} loading="lazy" className={`object-cover ${className}`} />;
}
