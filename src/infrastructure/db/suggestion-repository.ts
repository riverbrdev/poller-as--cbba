import { and, asc, eq } from "drizzle-orm";
import type { SuggestionRepository } from "@/application/ports/suggestion-repository";
import type { Db } from "./client";
import { suggestions, users } from "./schema";

export function createDrizzleSuggestionRepository(db: Db): SuggestionRepository {
  return {
    async createIfAbsent({ userId, name, zone, address, mapsUrl }) {
      // Una sola sentencia: dos envíos simultáneos dejan una sola fila (suggestions_pending_unique).
      const rows = await db
        .insert(suggestions)
        .values({ userId, name, zone, address, mapsUrl })
        .onConflictDoNothing()
        .returning({ id: suggestions.id });
      return rows.length === 1;
    },

    async listPendingByUser(userId) {
      return db
        .select({ name: suggestions.name, zone: suggestions.zone })
        .from(suggestions)
        .where(and(eq(suggestions.userId, userId), eq(suggestions.status, "pending")));
    },

    async listPending() {
      const rows = await db
        .select({
          id: suggestions.id,
          name: suggestions.name,
          zone: suggestions.zone,
          address: suggestions.address,
          mapsUrl: suggestions.mapsUrl,
          createdAt: suggestions.createdAt,
          username: users.username,
        })
        .from(suggestions)
        .innerJoin(users, eq(users.id, suggestions.userId))
        .where(eq(suggestions.status, "pending"))
        .orderBy(asc(suggestions.createdAt), asc(suggestions.id));
      // Para sugerir hace falta @usuario, así que no debería faltar; la columna admite null.
      return rows.map(({ username, ...row }) => ({ ...row, suggestedBy: username ?? "sin_usuario" }));
    },
  };
}
