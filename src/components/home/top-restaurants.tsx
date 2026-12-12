import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { RANKING_HREF } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import { TOP_TEXT } from "./messages";
import { RestaurantCard, type RestaurantCardData } from "./restaurant-card";

/** Cuántas pollerías muestra el adelanto del ranking en la home. */
export const TOP_COUNT = 3;

/**
 * Adelanto del ranking en la home: las primeras pollerías con calificaciones, en el orden del servidor,
 * y el enlace a /ranking. Sin calificaciones todavía, no se muestra.
 */
export function TopRestaurants({ restaurants }: { restaurants: RestaurantCardData[] }) {
  const top = restaurants.filter((restaurant) => restaurant.rating.display !== null).slice(0, TOP_COUNT);
  if (top.length === 0) {
    return null;
  }

  return (
    <section id="top" aria-labelledby="top-title" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-brand-ink">{TOP_TEXT.eyebrow}</p>
          <h2 id="top-title" className="mt-2 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{TOP_TEXT.title}</h2>
          <p className="mt-2 text-base text-ink-muted">{TOP_TEXT.lead}</p>
        </div>
        <Link href={RANKING_HREF} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "hidden sm:inline-flex")}>
          {TOP_TEXT.seeAll}
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>
      <ol className="grid gap-2.5 sm:gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        {top.map((restaurant) => (
          <li key={restaurant.slug}>
            <RestaurantCard restaurant={restaurant} />
          </li>
        ))}
      </ol>
      {/* En celular el enlace va al final, a lo ancho y al alcance del pulgar. */}
      <Link href={RANKING_HREF} className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "mt-5 w-full sm:hidden")}>
        {TOP_TEXT.seeAll}
        <ArrowRight aria-hidden="true" />
      </Link>
    </section>
  );
}
