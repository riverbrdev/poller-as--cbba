import { eq, sql } from "drizzle-orm";
import type { PanettoneVoteRepository } from "@/application/ports/panettone-vote-repository";
import type { PanettoneSlug } from "@/domain/panettone/choices";
import { normalizePanettoneCounts } from "@/domain/panettone/votes";
import type { Db } from "./client";
import { panettoneVotes } from "./schema";

export function createDrizzlePanettoneVoteRepository(db: Db): PanettoneVoteRepository {
  return {
    async counts() {
      const rows = await db
        .select({
          slug: panettoneVotes.panettoneSlug,
          count: sql<number>`count(*)::int`,
        })
        .from(panettoneVotes)
        .groupBy(panettoneVotes.panettoneSlug);

      const partial: Record<string, number> = {};
      for (const row of rows) {
        partial[row.slug] = Number(row.count);
      }
      return normalizePanettoneCounts(partial);
    },

    async choiceFor(userId) {
      const [row] = await db
        .select({ slug: panettoneVotes.panettoneSlug })
        .from(panettoneVotes)
        .where(eq(panettoneVotes.userId, userId))
        .limit(1);
      return (row?.slug as PanettoneSlug | undefined) ?? null;
    },

    async voteIfAbsent(userId, slug) {
      // Una sola sentencia: dos envíos simultáneos dejan una sola fila (la primera),
      // respaldada por la clave primaria user_id.
      const rows = await db
        .insert(panettoneVotes)
        .values({ userId, panettoneSlug: slug })
        .onConflictDoNothing({ target: panettoneVotes.userId })
        .returning({ userId: panettoneVotes.userId });
      return rows.length === 1;
    },
  };
}
