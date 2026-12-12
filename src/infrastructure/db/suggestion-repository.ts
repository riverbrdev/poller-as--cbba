import { and, asc, eq, sql } from "drizzle-orm";
import type { SuggestionRepository } from "@/application/ports/suggestion-repository";
import type { Db } from "./client";
import { restaurants, suggestions, users } from "./schema";
import { isRestaurantSlugTaken } from "./unique-violation";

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

    async approve({ suggestionId, reviewerId, restaurant }) {
      // Una sola sentencia, porque el driver HTTP no tiene transacciones interactivas: si el alta falla,
      // la sugerencia vuelve a quedar pendiente. Con dos admins a la vez, el segundo UPDATE espera al
      // primero, ya no la encuentra pendiente y no inserta nada.
      try {
        const result = await db.execute(sql`
          with claimed as (
            update ${suggestions}
            set status = 'approved', reviewed_by = ${reviewerId}::uuid, reviewed_at = now()
            where ${suggestions.id} = ${suggestionId}::uuid and ${suggestions.status} = 'pending'
            returning id
          )
          insert into ${restaurants} (name, slug, zone, address, maps_url, photo_url)
          select ${restaurant.name}::text, ${restaurant.slug}::text, ${restaurant.zone}::text,
                 ${restaurant.address}::text, ${restaurant.mapsUrl}::text, ${restaurant.photoUrl}::text
          from claimed
          returning id
        `);
        return result.rows.length === 1 ? "approved" : "already_reviewed";
      } catch (error) {
        if (isRestaurantSlugTaken(error)) {
          return "slug_taken";
        }
        throw error;
      }
    },

    async reject(suggestionId, reviewerId) {
      const rows = await db
        .update(suggestions)
        .set({ status: "rejected", reviewedBy: reviewerId, reviewedAt: sql`now()` })
        .where(and(eq(suggestions.id, suggestionId), eq(suggestions.status, "pending")))
        .returning({ id: suggestions.id });
      return rows.length === 1;
    },
  };
}
