import Link from "next/link";
import { cn } from "@/components/lib/utils";
import { CategoryIcon } from "@/components/navigation/category-icon";
import { CATEGORY_NAV_LABEL, CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { rankingHref } from "@/components/navigation/routes";
import type { FoodCategory } from "@/domain/restaurant/category";

/** Cambia el ranking de comida. Son enlaces: cada comida tiene su propia dirección para compartir. */
export function CategorySelector({ categories, active }: { categories: FoodCategory[]; active: FoodCategory }) {
  if (categories.length < 2) return null;

  return (
    <nav aria-label={CATEGORY_NAV_LABEL} className="mb-4 flex gap-1 rounded-2xl border border-line bg-white p-1 shadow-soft sm:max-w-md">
      {categories.map((category) => (
        <Link
          key={category}
          href={rankingHref(category)}
          aria-current={category === active ? "page" : undefined}
          className={cn(
            "flex min-h-11 flex-auto items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-bold transition-colors",
            category === active ? "bg-brand-dark text-white" : "text-ink-muted hover:bg-brand-soft hover:text-brand-ink",
          )}
        >
          <CategoryIcon category={category} className="size-4 shrink-0 max-[379px]:hidden" />
          {CATEGORY_TEXT[category].name}
        </Link>
      ))}
    </nav>
  );
}
