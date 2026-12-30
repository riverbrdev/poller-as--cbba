import type { ReactNode } from "react";
import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { restaurantHref } from "@/components/navigation/routes";
import { PhotoImage } from "@/components/photo/photo-image";
import type { FoodCategory } from "@/domain/restaurant/category";

type FavoriteSummaryProps = {
  restaurant: { slug: string; name: string; zone: string; category: FoodCategory; photoUrl: string | null };
  /** Línea extra bajo la zona (nota propia). */
  children?: ReactNode;
};

/** Foto, nombre (enlace a la ficha), tipo de comida y zona de un local guardado. */
export function FavoriteSummary({ restaurant, children }: FavoriteSummaryProps) {
  return (
    <div className="flex min-w-0 flex-1 items-start gap-3">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-photo-placeholder">
        {restaurant.photoUrl ? (
          <PhotoImage src={restaurant.photoUrl} alt="" sizes="4rem" className="object-cover" />
        ) : (
          <span aria-hidden="true" className="grid h-full place-items-center text-brand-ink/60"><UtensilsCrossed className="size-6" /></span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-base leading-snug font-extrabold wrap-anywhere">
          <Link href={restaurantHref(restaurant)} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
            {restaurant.name}
          </Link>
        </h3>
        <p className="-mt-1.5 text-xs text-ink-muted wrap-anywhere">
          {CATEGORY_TEXT[restaurant.category].name} · {restaurant.zone}
        </p>
        {children}
      </div>
    </div>
  );
}
