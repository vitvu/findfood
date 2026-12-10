import { tagLabel } from "./format";
import { TAG_ICONS } from "./icons";

export default function TagChip({ slug, active, onClick }: { slug: string; active?: boolean; onClick?: () => void }) {
  const Icon = TAG_ICONS[slug];
  const cls = `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption font-medium transition ${
    active ? "bg-primary text-white" : "bg-white/70 text-secondary ring-1 ring-line"
  }`;
  const body = <>{Icon && <Icon className="size-3.5" aria-hidden />}{tagLabel(slug)}</>;
  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={active} className={`${cls} hover:ring-primary/40`}>{body}</button>
  ) : (
    <span className={cls}>{body}</span>
  );
}
