"use server";

import { revalidatePath } from "next/cache";
import { friendshipMutationSchema } from "@/app/_lib/friendship-schemas";
import { friendshipsEnabled } from "@/app/_lib/friendships-enabled";
import type { FriendshipOperation } from "@/application/ports/friendship-repository";
import { auth } from "@/composition/auth";
import { rateLimiters, useCases } from "@/composition/container";

export async function mutateFriendshipAction(input: { username: string; operation: FriendshipOperation }): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!friendshipsEnabled()) return { ok: false, error: "disabled" };
  const parsed = friendshipMutationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  const session = await auth();
  if (!session?.user.id) return { ok: false, error: "unauthenticated" };
  const limit = await rateLimiters.friendshipMutation.limit(`user:${session.user.id}`);
  if (!limit.success) return { ok: false, error: "rate_limited" };
  const result = await useCases.mutateFriendship(session.user.id, parsed.data.username, parsed.data.operation);
  if (result.ok) {
    revalidatePath("/amigos");
    revalidatePath("/mi-perfil");
    revalidatePath(`/u/${parsed.data.username.toLowerCase()}`);
  }
  return result;
}
