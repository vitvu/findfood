import { supabaseAnon } from "./supabase/server";
import type { Restaurant } from "./types";

type Row = Omit<Restaurant, "tags"> & { restaurant_tags: { tags: { slug: string } | null }[] };

const SELECT = "*, reviews(*), restaurant_tags(tags(slug))";

const flatten = ({ restaurant_tags, ...r }: Row): Restaurant => ({
  ...r,
  tags: restaurant_tags.map((t) => t.tags?.slug).filter((s): s is string => !!s),
});

export async function fetchRestaurants(): Promise<Restaurant[]> {
  const { data, error } = await supabaseAnon().from("restaurants").select(SELECT);
  if (error) throw new Error(error.message);
  return (data as unknown as Row[]).map(flatten);
}

export async function fetchRestaurant(id: string): Promise<Restaurant | null> {
  const { data, error } = await supabaseAnon()
    .from("restaurants")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? flatten(data as unknown as Row) : null;
}
