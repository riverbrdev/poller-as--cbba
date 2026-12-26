import { Drumstick, Hamburger, Pizza } from "lucide-react";
import type { FoodCategory } from "@/domain/restaurant/category";

const ICONS = { chicken: Drumstick, burger: Hamburger, pizza: Pizza } as const satisfies Record<FoodCategory, unknown>;

/** Ícono de cada comida. Decorativo: el nombre siempre va escrito al lado. */
export function CategoryIcon({ category, className }: { category: FoodCategory; className?: string }) {
  const Icon = ICONS[category];
  return <Icon className={className} aria-hidden="true" />;
}
