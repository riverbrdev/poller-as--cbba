import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { CategoryIcon } from "@/components/navigation/category-icon";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { rankingHref } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import type { FoodCategory } from "@/domain/restaurant/category";
import { FOOD_HOME_TEXT } from "./messages";
import { RestaurantCard, type RestaurantCardData } from "./restaurant-card";

export type FoodLeader = { category: FoodCategory; leader: RestaurantCardData | null };

/** El primero de cada comida. Si ninguno tiene nota, la tarjeta invita a calificar. */
export function BestOfEach({ items }: { items: FoodLeader[] }) {
  return (
    <section id="top" aria-labelledby="best-title" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <h2 id="best-title" className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{FOOD_HOME_TEXT.bestTitle}</h2>
      <p className="mt-2 max-w-xl text-base text-ink-muted">{FOOD_HOME_TEXT.bestLead}</p>

      <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        {items.map(({ category, leader }) => (
          <li key={category} className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="flex min-w-0 items-center gap-2 text-base font-extrabold">
                <CategoryIcon category={category} className="size-5 shrink-0 text-brand" />
                <span className="min-w-0 leading-tight">
                  {CATEGORY_TEXT[category].name}
                  {leader ? (
                    <span className="font-semibold text-ink-muted"> · {leader.rating.status === "ranked" ? FOOD_HOME_TEXT.leader : FOOD_HOME_TEXT.first}</span>
                  ) : null}
                </span>
              </p>
              <Link
                href={rankingHref(category)}
                aria-label={FOOD_HOME_TEXT.seeRankingLabel(category)}
                className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-bold text-brand-ink underline-offset-4 hover:underline"
              >
                {FOOD_HOME_TEXT.seeRanking}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            {leader ? (
              <div className="flex-1">
                <RestaurantCard restaurant={leader} />
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-start justify-center gap-2 rounded-2xl border border-dashed border-line-strong bg-white p-4">
                <p className="text-base font-extrabold">{FOOD_HOME_TEXT.emptyTitle(category)}</p>
                <p className="text-sm text-ink-muted">{FOOD_HOME_TEXT.emptyLead}</p>
                <Link href={rankingHref(category)} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "mt-1")}>
                  {FOOD_HOME_TEXT.emptyAction(category)}
                </Link>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
