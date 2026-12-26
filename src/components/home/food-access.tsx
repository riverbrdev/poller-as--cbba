import Link from "next/link";
import { ArrowRight, Dices } from "lucide-react";
import { CategoryIcon } from "@/components/navigation/category-icon";
import { CATEGORY_NAV_LABEL, CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { rankingHref, ROULETTE_HREF } from "@/components/navigation/routes";
import type { FoodCategory } from "@/domain/restaurant/category";
import { FOOD_HOME_TEXT } from "./messages";

export type FoodAccess = { category: FoodCategory; count: number };

/** Los accesos grandes de la portada: un toque lleva al ranking de esa comida. */
export function FoodAccessList({ items }: { items: FoodAccess[] }) {
  return (
    <nav aria-label={CATEGORY_NAV_LABEL}>
      {/* En celular van las tres en una fila para que la ruleta quede a la vista. */}
      <ul className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-2.5">
        {items.map(({ category, count }) => (
          <li key={category} className="min-w-0">
            <Link
              href={rankingHref(category)}
              className="flex h-full min-h-24 flex-col items-center gap-2 rounded-2xl bg-brand-dark px-1 py-3 text-center text-white shadow-card transition-[translate,background-color,box-shadow,scale] hover:-translate-y-0.5 hover:bg-brand-ink hover:shadow-card-hover active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:items-start sm:p-4 sm:text-left"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-ink">
                <CategoryIcon category={category} className="size-6" />
              </span>
              <span className="leading-tight">
                <span className="block text-[13px] font-extrabold sm:text-lg">{CATEGORY_TEXT[category].name}</span>
                <span className="hidden text-sm font-semibold text-white/90 sm:block">{FOOD_HOME_TEXT.places(category, count)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Entrada a la ruleta, para quien no quiere elegir. */
export function RouletteEntryLink() {
  return (
    <Link
      href={ROULETTE_HREF}
      className="group flex min-h-14 items-center gap-3 rounded-2xl border-2 border-dashed border-brand/50 bg-brand-soft px-3 py-2 text-brand-ink transition-[border-color,scale] hover:border-brand-ink active:scale-[0.98] motion-reduce:transition-none"
    >
      <Dices aria-hidden="true" className="size-7 shrink-0 transition-transform duration-300 group-hover:rotate-12 motion-reduce:transition-none" />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-base font-extrabold">{FOOD_HOME_TEXT.rouletteTitle}</span>
        <span className="block text-sm font-semibold">{FOOD_HOME_TEXT.rouletteAction}</span>
      </span>
      <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
    </Link>
  );
}
