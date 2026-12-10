import {
  Beef, Bike, BookOpen, Coffee, Croissant, CupSoda, Drumstick, Fish, Flame, Hamburger, IceCreamCone,
  Leaf, Pizza, Plug, Sandwich, Soup, Star, UtensilsCrossed, Wifi, Zap, type LucideIcon,
} from "lucide-react";
import type { CuisineKind } from "./format";

export const TAG_ICONS: Record<string, LucideIcon> = {
  "o-cam": Plug, wifi: Wifi, "ngoi-hoc": BookOpen, "an-nhanh": Zap, "ship-truong": Bike,
};

export const CUISINE_ICONS: Record<CuisineKind, LucideIcon> = {
  coffee: Coffee, "bubble-tea": CupSoda, tea: Leaf, "ice-cream": IceCreamCone, noodle: Soup, breakfast: Croissant,
  asian: Soup, pizza: Pizza, burger: Hamburger, sandwich: Sandwich, chicken: Drumstick, seafood: Fish,
  steak: Beef, grill: Flame, other: UtensilsCrossed,
};

/** Sao đặc (icon SVG, không dùng ký tự). */
export function StarIcon({ className = "size-3.5", filled = true }: { className?: string; filled?: boolean }) {
  return <Star className={className} fill={filled ? "currentColor" : "none"} strokeWidth={filled ? 0 : 1.75} aria-hidden />;
}

/** Hàng sao 1–5. */
export function Stars({ value, className = "size-3.5" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value} sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${className} ${n <= value ? "text-primary" : "text-black/15"}`} fill="currentColor" strokeWidth={0} aria-hidden />
      ))}
    </span>
  );
}
