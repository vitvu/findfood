import { TAG_ICONS, tagLabel } from "./format";

export default function TagChip({ slug, active, onClick }: { slug: string; active?: boolean; onClick?: () => void }) {
  const cls = `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption font-medium transition ${
    active ? "bg-primary text-white" : "bg-white/70 text-secondary ring-1 ring-line"
  }`;
  const body = <>{TAG_ICONS[slug] && <span aria-hidden>{TAG_ICONS[slug]}</span>}{tagLabel(slug)}</>;
  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={active} className={`${cls} hover:ring-primary/40`}>{body}</button>
  ) : (
    <span className={cls}>{body}</span>
  );
}
