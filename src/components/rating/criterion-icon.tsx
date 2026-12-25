import { HandPlatter, Store, UtensilsCrossed } from "lucide-react";
import { CategoryIcon } from "@/components/navigation/category-icon";
import type { FoodCategory } from "@/domain/restaurant/category";
import type { RatingCriterionKey } from "@/domain/rating/criteria";

const ICONS = {
  portion: UtensilsCrossed,
  service: HandPlatter,
  place: Store,
} as const satisfies Record<Exclude<RatingCriterionKey, "flavor">, unknown>;

/** Icono lineal de cada criterio. Es decorativo: el título del criterio da el significado. El sabor usa el de su comida. */
export function CriterionIcon({ criterion, category = "chicken", size = 20 }: { criterion: RatingCriterionKey; category?: FoodCategory; size?: number }) {
  if (criterion === "flavor") {
    return (
      <span className="grid place-items-center" style={{ width: size, height: size }}>
        <CategoryIcon category={category} className="size-full" />
      </span>
    );
  }
  const Icon = ICONS[criterion];
  return <Icon size={size} aria-hidden="true" />;
}
