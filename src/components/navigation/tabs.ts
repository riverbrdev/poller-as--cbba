import { CHRISTMAS_HREF } from "./routes";

/** Quita la pestaña de Navidad cuando el servidor dice que la temporada terminó. */
export function filterSeasonalTabs<T extends { href: string }>(tabs: readonly T[], showChristmas: boolean): T[] {
  return tabs.filter((tab) => showChristmas || tab.href !== CHRISTMAS_HREF);
}
