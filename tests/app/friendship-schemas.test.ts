import { describe, expect, it } from "vitest";
import { friendshipMutationSchema, friendshipSearchParamsSchema } from "@/app/_lib/friendship-schemas";

describe("esquemas de amistades", () => {
  it("valida username y operación en mutaciones", () => {
    for (const operation of ["send", "accept", "reject", "cancel", "remove"]) {
      expect(friendshipMutationSchema.safeParse({ username: "User_123", operation }).success).toBe(true);
    }
    for (const username of ["ab", "a".repeat(21), "@alice", "a%b", "ábc"]) {
      expect(friendshipMutationSchema.safeParse({ username, operation: "send" }).success).toBe(false);
    }
    expect(friendshipMutationSchema.safeParse({ username: "alice", operation: "approve" }).success).toBe(false);
  });
  it("aplica valores seguros a parámetros inválidos", () => {
    expect(friendshipSearchParamsSchema.parse({})).toEqual({ tab: "friends", q: "", offset: 0 });
    expect(friendshipSearchParamsSchema.parse({ tab: "search", q: "@User_123", offset: "20" })).toEqual({ tab: "search", q: "@User_123", offset: 20 });
    expect(friendshipSearchParamsSchema.parse({ tab: "other", q: "x".repeat(22), offset: "-1" })).toEqual({ tab: "friends", q: "", offset: 0 });
    expect(friendshipSearchParamsSchema.parse({ offset: "1.5" }).offset).toBe(0);
    expect(friendshipSearchParamsSchema.parse({ offset: "9007199254740992" }).offset).toBe(0);
  });
});
