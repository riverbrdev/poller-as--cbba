import type { FriendshipList, FriendshipOperation, FriendshipPage, FriendshipRepository } from "@/application/ports/friendship-repository";
import type { UserRepository } from "@/application/ports/user-repository";
import { normalizeUsername, validateUsername } from "@/domain/user/username";

const PAGE_SIZE = 20;
const prefixPattern = /^[a-zA-Z0-9_]{3,20}$/;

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
    async getFriendshipPage(
      viewerId: string,
      list: FriendshipList,
      query: string,
      offset: number,
      allowSearch: (actorId: string) => Promise<boolean>,
    ): Promise<{ incoming: number; page: FriendshipPage; notice?: "invalid_search" | "rate_limited" } | null> {
      if (!Number.isSafeInteger(offset) || offset < 0 || !["friends", "requests", "search"].includes(list)) return null;

      const prefix = query.trim().replace(/^@/, "");
      let notice: "invalid_search" | "rate_limited" | undefined;
      let includeListing = true;
      if (list === "search") {
        if (!prefixPattern.test(prefix)) {
          includeListing = false;
          if (query) notice = "invalid_search";
        } else if (!await allowSearch(viewerId)) {
          includeListing = false;
          notice = "rate_limited";
        }
      }

      const result = await friendships.loadPage({
        viewerId,
        ...(includeListing ? { listing: { list, query: list === "search" ? prefix.toLowerCase() : "", offset, limit: PAGE_SIZE } } : {}),
      });
      if (!result) return null;
      return notice ? { ...result, notice } : result;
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
