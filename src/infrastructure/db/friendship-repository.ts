import { and, count, eq, isNotNull, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { FriendshipRepository, FriendshipState } from "@/application/ports/friendship-repository";
import type { Db } from "./client";
import { friendships, users } from "./schema";

const pair = (viewerId: string, targetId: string) => or(
  and(eq(friendships.requesterId, viewerId), eq(friendships.recipientId, targetId)),
  and(eq(friendships.requesterId, targetId), eq(friendships.recipientId, viewerId)),
);

function state(status: "pending" | "accepted" | null, requesterId: string | null, viewerId: string): FriendshipState {
  if (status === null) return "none";
  if (status === "accepted") return "friend";
  return requesterId === viewerId ? "outgoing" : "incoming";
}

export function createDrizzleFriendshipRepository(db: Db): FriendshipRepository {
  return {
    async getState(viewerId, targetId) {
      const [row] = await db.select({ status: friendships.status, requesterId: friendships.requesterId })
        .from(friendships).where(pair(viewerId, targetId)).limit(1);
      return row ? state(row.status, row.requesterId, viewerId) : "none";
    },
    async loadPage({ viewerId, listing }) {
      const actor = alias(users, "friendship_actor");
      const escaped = (listing?.query ?? "").replace(/[\\%_]/g, "\\$&");
      const candidates = db.select({
        id: users.id,
        username: users.username,
        status: friendships.status,
        requesterId: friendships.requesterId,
      })
        .from(users)
        .leftJoin(friendships, or(
          and(eq(friendships.requesterId, viewerId), eq(friendships.recipientId, users.id)),
          and(eq(friendships.recipientId, viewerId), eq(friendships.requesterId, users.id)),
        ))
        .where(and(
          ne(users.id, viewerId),
          isNotNull(users.username),
          listing?.list === "search"
            ? sql`lower(${users.username}) like lower(${`${escaped}%`}) escape '\\'`
            : eq(friendships.status, listing?.list === "friends" ? "accepted" : "pending"),
        ))
        .orderBy(sql`lower(${users.username})`, users.id)
        .limit(listing ? listing.limit + 1 : 0)
        .offset(listing?.offset ?? 0)
        .as("friendship_candidates");
      const incoming = db.select({ value: count() }).from(friendships)
        .where(and(eq(friendships.recipientId, viewerId), eq(friendships.status, "pending")));
      const rows = await db.select({
        incoming: sql<number>`(${incoming})`.mapWith(Number),
        username: candidates.username,
        status: candidates.status,
        requesterId: candidates.requesterId,
      }).from(actor)
        .leftJoinLateral(candidates, sql`true`)
        .where(and(eq(actor.id, viewerId), isNotNull(actor.username)))
        .orderBy(sql`lower(${candidates.username})`, candidates.id);
      const first = rows[0];
      if (!first) return null;
      const limit = listing?.limit ?? 0;
      return {
        incoming: first.incoming,
        page: {
          people: rows.slice(0, limit).flatMap((row) => row.username === null ? [] : [{
            username: row.username, state: state(row.status, row.requesterId, viewerId),
          }]),
          hasMore: rows.length > limit && first.username !== null,
        },
      };
    },
    async countIncoming(viewerId) {
      const [row] = await db.select({ value: count() }).from(friendships)
        .where(and(eq(friendships.recipientId, viewerId), eq(friendships.status, "pending")));
      return row?.value ?? 0;
    },
    async mutate(viewerId, targetId, operation) {
      if (viewerId === targetId) return false;
      if (operation === "send") {
        const rows = await db.insert(friendships).values({ requesterId: viewerId, recipientId: targetId })
          .onConflictDoNothing().returning({ requesterId: friendships.requesterId });
        return rows.length > 0;
      }
      if (operation === "accept") {
        const rows = await db.update(friendships).set({ status: "accepted", acceptedAt: new Date() })
          .where(and(eq(friendships.requesterId, targetId), eq(friendships.recipientId, viewerId), eq(friendships.status, "pending")))
          .returning({ requesterId: friendships.requesterId });
        return rows.length > 0;
      }
      const condition = operation === "remove" ? and(pair(viewerId, targetId), eq(friendships.status, "accepted"))
        : and(eq(friendships.requesterId, operation === "cancel" ? viewerId : targetId),
          eq(friendships.recipientId, operation === "cancel" ? targetId : viewerId), eq(friendships.status, "pending"));
      const rows = await db.delete(friendships).where(condition).returning({ requesterId: friendships.requesterId });
      return rows.length > 0;
    },
  };
}
