import { describe, expect, it } from "vitest";
import { createGetPanettoneVoting } from "@/application/panettone/get-panettone-voting";
import { createVotePanettone } from "@/application/panettone/vote-panettone";
import type { PanettoneVoteRepository } from "@/application/ports/panettone-vote-repository";
import type { PanettoneSlug } from "@/domain/panettone/choices";
import type { PanettoneCounts } from "@/domain/panettone/votes";
import { emptyPanettoneCounts } from "@/domain/panettone/votes";
import { createFakeUserRepository } from "./fakes";

function setup(username: string | null = "tester") {
  const votesByUser = new Map<string, PanettoneSlug>();
  const votes: PanettoneVoteRepository = {
    counts: async () => {
      const counts: PanettoneCounts = emptyPanettoneCounts();
      for (const slug of votesByUser.values()) counts[slug] += 1;
      return counts;
    },
    choiceFor: async (userId) => votesByUser.get(userId) ?? null,
    voteIfAbsent: async (userId, slug) => {
      if (votesByUser.has(userId)) return false;
      votesByUser.set(userId, slug);
      return true;
    },
  };
  const users = createFakeUserRepository([
    { id: "u1", username, name: "Test", email: "test@example.com", googleId: null, passwordHash: "hash", avatarUrl: null },
  ]);
  const deps = { votes, users };
  return { vote: createVotePanettone(deps), get: createGetPanettoneVoting(deps), votes, deps };
}

describe("Votación de panetones", () => {
  it("registra un upvote, suma el conteo y muestra la elección propia", async () => {
    const { vote, get } = setup();
    expect(await vote({ userId: "u1", choice: "donofrio" })).toEqual({ ok: true, choice: "donofrio" });
    expect(await get("u1")).toMatchObject({
      myChoice: "donofrio",
      total: 1,
      leader: "donofrio",
      counts: { ...emptyPanettoneCounts(), donofrio: 1 },
    });
    expect((await get()).myChoice).toBeNull();
  });

  it("no permite cambiar de panetón ni votar dos veces", async () => {
    const { vote, votes } = setup();
    expect(await vote({ userId: "u1", choice: "arcor" })).toEqual({ ok: true, choice: "arcor" });
    expect(await vote({ userId: "u1", choice: "pil" })).toEqual({ ok: false, error: "already_voted" });
    expect(await vote({ userId: "u1", choice: "arcor" })).toEqual({ ok: false, error: "already_voted" });
    expect(await votes.counts()).toEqual({ ...emptyPanettoneCounts(), arcor: 1 });
  });

  it("acepta solo los panetones de la votación", async () => {
    const { vote } = setup();
    expect(await vote({ userId: "u1", choice: "otro" })).toEqual({ ok: false, error: "invalid_choice" });
    expect(await vote({ userId: "u1", choice: "" })).toEqual({ ok: false, error: "invalid_choice" });
  });

  it("exige cuenta existente y nombre de usuario", async () => {
    expect(await setup().vote({ userId: "ausente", choice: "pil" })).toEqual({ ok: false, error: "user_not_found" });
    expect(await setup(null).vote({ userId: "u1", choice: "pil" })).toEqual({ ok: false, error: "username_required" });
  });

  it("admite solo uno de dos envíos simultáneos", async () => {
    const { vote } = setup();
    const results = await Promise.all([
      vote({ userId: "u1", choice: "pil" }),
      vote({ userId: "u1", choice: "hipermaxi" }),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
  });

  it("expone el líder por cantidad de upvotes y el empate", async () => {
    const { vote, deps } = setup();
    deps.votes.voteIfAbsent("u2", "arcor");
    deps.votes.voteIfAbsent("u3", "arcor");
    const getWithVotes = createGetPanettoneVoting(deps);
    await vote({ userId: "u1", choice: "donofrio" });
    expect(await getWithVotes()).toMatchObject({
      total: 3,
      leader: "arcor",
      counts: { ...emptyPanettoneCounts(), donofrio: 1, arcor: 2 },
    });
    await deps.votes.voteIfAbsent("u4", "donofrio");
    await deps.votes.voteIfAbsent("u5", "donofrio");
    await deps.votes.voteIfAbsent("u6", "arcor");
    expect((await getWithVotes()).leader).toBeNull();
    expect((await getWithVotes()).leadersCount).toBe(2);
  });
});
