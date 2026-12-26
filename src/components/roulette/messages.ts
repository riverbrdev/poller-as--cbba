import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import type { FoodCategory } from "@/domain/restaurant/category";
import { ROULETTE_SAFE_MIN_RATINGS, ROULETTE_SAFE_POOL_SIZE } from "@/domain/restaurant/roulette";

export const ROULETTE_TEXT = {
  title: "No sé qué comer",
  lead: "Elige qué quieres y toca Girar.",
  filterLabel: "¿Qué quieres comer?",
  anyFood: "Cualquiera",
  modeLabel: "¿Entre qué locales?",
  risk: "Arriesgarme",
  riskHelp: "Todos, también los nuevos",
  safe: "Algo seguro",
  safeHelp: `Los ${ROULETTE_SAFE_POOL_SIZE} con mejor nota (mínimo ${ROULETTE_SAFE_MIN_RATINGS} calificaciones)`,
  spin: "Girar",
  again: "Girar otra vez",
  spinningButton: "Girando…",
  wheelButton: "Girar la ruleta",
  spinning: "Girando la ruleta…",
  winner: "Te toca",
  only: "Es el único que hay por ahora.",
  see: "Ver este local",
  unrated: "Sin calificaciones todavía",
  score: (value: string, label: string, count: number) =>
    `${value} de 10, ${label} · ${count === 1 ? "1 calificación" : `${count} calificaciones`}`,
  noFavorites: (filter: FoodCategory | "any") =>
    `Todavía no hay favoritos${filter === "any" ? "" : ` en ${CATEGORY_TEXT[filter].food}`}: ningún local llega a ${ROULETTE_SAFE_MIN_RATINGS} calificaciones. Elige «Arriesgarme» y prueba uno nuevo.`,
  rate: "Calificar uno que ya probé",
  empty: "Todavía no hay locales para sortear. Vuelve pronto.",
} as const;
