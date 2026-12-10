import type { RestaurantFilters, RestaurantSummary } from "@/lib/types";

/** Nguồn quán đã lọc. Bản thật: fetchRestaurants() + filterRestaurants() của B (lib/queries.ts, lib/restaurants.ts). */
export type RestaurantSource = (filters: RestaurantFilters) => Promise<RestaurantSummary[]>;
