import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import type { FoodCategory } from "@/domain/restaurant/category";
import { ROULETTE_SAFE_MIN_RATINGS, ROULETTE_SAFE_POOL_SIZE } from "@/domain/restaurant/roulette";

export const ROULETTE_TEXT = {
  title: "No sé qué comer",
  lead: "Gira la ruleta y sal a probar.",
  filterLabel: "¿Qué comida?",
  anyFood: "Cualquiera",
  risk: "Arriesgarme",
  safe: "Algo seguro",
  help: `Arriesgarme: cualquier local. Algo seguro: uno de los ${ROULETTE_SAFE_POOL_SIZE} con mejor nota y ${ROULETTE_SAFE_MIN_RATINGS} calificaciones o más.`,
  spinning: "Girando la ruleta…",
  winner: "Te toca",
  only: "Es el único que hay por ahora.",
  see: "Ver este local",
  unrated: "Sin calificaciones todavía",
  score: (value: string, label: string, count: number) =>
    `${value} de 10, ${label} · ${count === 1 ? "1 calificación" : `${count} calificaciones`}`,
  noFavorites: (filter: FoodCategory | "any") =>
    `Todavía no hay favoritos${filter === "any" ? "" : ` en ${CATEGORY_TEXT[filter].food}`}: ningún local llega a ${ROULETTE_SAFE_MIN_RATINGS} calificaciones. Toca «Arriesgarme» y prueba uno nuevo.`,
  rate: "Calificar uno que ya probé",
  empty: "Todavía no hay locales para sortear. Vuelve pronto.",
  wheelLabel: "Ruleta de locales",
} as const;
