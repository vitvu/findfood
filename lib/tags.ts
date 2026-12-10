export type TagMapping = Record<string, string[]>; // tên quán → slug tag

const key = (s: string) => s.trim().toLowerCase();

/** Chuyển mapping tên quán → tag thành các dòng restaurant_tags. Báo tên/slug không khớp. */
export function resolveTagRows(
  mapping: TagMapping,
  restaurants: { id: string; name: string }[],
  tags: { id: number; slug: string }[],
) {
  const rByName = new Map(restaurants.map((r) => [key(r.name), r.id]));
  const tBySlug = new Map(tags.map((t) => [t.slug, t.id]));
  const rows: { restaurant_id: string; tag_id: number }[] = [];
  const unknownRestaurants: string[] = [];
  const unknownTags = new Set<string>();

  for (const [name, slugs] of Object.entries(mapping)) {
    const restaurant_id = rByName.get(key(name));
    if (!restaurant_id) { unknownRestaurants.push(name); continue; }
    for (const slug of new Set(slugs)) {
      const tag_id = tBySlug.get(slug);
      if (tag_id == null) unknownTags.add(slug);
      else rows.push({ restaurant_id, tag_id });
    }
  }
  return { rows, unknownRestaurants, unknownTags: [...unknownTags] };
}
