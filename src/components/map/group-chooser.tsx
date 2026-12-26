"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { ListedRestaurant } from "./map-state";
import { MAP_TEXT } from "./messages";
import { RestaurantList } from "./restaurant-list";

type GroupChooserProps = {
  restaurants: readonly ListedRestaurant[];
  onSelect: (slug: string) => void;
  onClose: () => void;
};

/** Para locales tan juntos que el mapa no puede separarlos: se elige de una lista corta. */
export function GroupChooser({ restaurants, onSelect, onClose }: GroupChooserProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-labelledby="map-group-title"
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className="relative flex h-full flex-col p-3 outline-none lg:max-h-96 lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:shadow-card-hover"
    >
      <h2 id="map-group-title" className="pr-11 text-base font-extrabold leading-snug">{MAP_TEXT.group(restaurants.length)}</h2>
      <button
        type="button"
        onClick={onClose}
        aria-label={MAP_TEXT.closeGroup}
        className="absolute right-1 top-1 grid size-11 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-surface-soft hover:text-ink"
      >
        <X aria-hidden="true" className="size-5" />
      </button>
      <div className="mt-3 min-h-0 overflow-y-auto overscroll-contain p-0.5">
        <RestaurantList restaurants={restaurants} onSelect={onSelect} />
      </div>
    </div>
  );
}
