import type { FriendshipList, FriendshipOperation, FriendshipRepository } from "@/application/ports/friendship-repository";
import type { UserRepository } from "@/application/ports/user-repository";
import { normalizeUsername, validateUsername } from "@/domain/user/username";

const PAGE_SIZE = 20;
const prefixPattern = /^[a-z0-9_]{3,20}$/;

export function createFriendshipUseCases({ users, friendships }: { users: UserRepository; friendships: FriendshipRepository }) {
  async function viewer(viewerId: string) {
    const user = await users.findById(viewerId);
    return user?.username ? user : null;
  }

  async function target(username: string) {
    if (!validateUsername(username).valid) return null;
    return users.findByUsername(normalizeUsername(username));
  }

  return {
    async getFriendshipState(viewerId: string, targetUsername: string) {
      const actor = await viewer(viewerId);
      if (!actor) return null;
      const other = await target(targetUsername);
      if (!other?.username || other.id === actor.id) return null;
      return friendships.getState(actor.id, other.id);
    },
    async listFriendshipPeople(viewerId: string, list: FriendshipList, query: string, offset: number) {
      const actor = await viewer(viewerId);
      if (!actor) return null;
      if (!Number.isSafeInteger(offset) || offset < 0 || !["friends", "requests", "search"].includes(list)) return null;
      const prefix = query.trim().replace(/^@/, "").toLowerCase();
      if (list === "search" && !prefixPattern.test(prefix)) return { people: [], hasMore: false };
      return friendships.list({ viewerId: actor.id, list, query: list === "search" ? prefix : "", offset, limit: PAGE_SIZE });
    },
    async countIncomingFriendships(viewerId: string) {
      const actor = await viewer(viewerId);
      return actor ? friendships.countIncoming(actor.id) : null;
    },
    async mutateFriendship(viewerId: string, targetUsername: string, operation: FriendshipOperation) {
      const actor = await users.findById(viewerId);
      if (!actor) return { ok: false, error: "user_not_found" } as const;
      if (!actor.username) return { ok: false, error: "username_required" } as const;
      const other = await target(targetUsername);
      if (!other?.username) return { ok: false, error: "target_not_found" } as const;
      if (actor.id === other.id) return { ok: false, error: "self" } as const;
      const changed = await friendships.mutate(actor.id, other.id, operation);
      return changed ? { ok: true } as const : { ok: false, error: "invalid_transition" } as const;
    },
  };
}
