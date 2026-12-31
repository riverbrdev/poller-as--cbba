import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitRule = { name: string; limit: number; window: Duration };

// Valores iniciales para el registro y el login por IP (SPEC §4, regla 7: ajustables).
export const RATE_LIMIT_RULES = {
  friendshipMutation: { name: "friendship-mutation", limit: 20, window: "1 h" },
  friendshipSearch: { name: "friendship-search", limit: 60, window: "1 h" },
  login: { name: "login", limit: 10, window: "10 m" },
  register: { name: "register", limit: 5, window: "1 h" },
  // SPEC §4 regla 7: 10 calificaciones por usuario por hora (clave user:<id>).
  rating: { name: "rating", limit: 10, window: "1 h" },
  // SPEC regla 9: 60 marcas "Útil" por usuario por hora (clave user:<id>).
  helpful: { name: "helpful", limit: 60, window: "1 h" },
  // Favoritos: 60 guardar o quitar por usuario por hora (clave user:<id>).
  favorite: { name: "favorite", limit: 60, window: "1 h" },
  // Sorteo: 5 intentos de participación por usuario por hora (clave user:<id>).
  raffle: { name: "raffle", limit: 5, window: "1 h" },
  // Especial Navidad: 5 intentos de voto por usuario por hora (clave user:<id>).
  panettoneVote: { name: "panettone-vote", limit: 5, window: "1 h" },
  // Salas: 5 creaciones por usuario por hora (clave user:<id>).
  roomCreate: { name: "room-create", limit: 5, window: "1 h" },
  // Salas: 60 votos cada 10 minutos por IP.
  roomVote: { name: "room-vote", limit: 60, window: "10 m" },
} as const satisfies Record<string, RateLimitRule>;

/** Límite por IP con ventana deslizante. Lee UPSTASH_REDIS_REST_URL y _TOKEN del entorno. */
export function createIpRateLimiter(rule: RateLimitRule): Ratelimit {
  return new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(rule.limit, rule.window),
    prefix: `delicocha:ratelimit:${rule.name}`,
  });
}
