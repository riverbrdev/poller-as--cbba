"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { GUEST_COOKIE, GUEST_COOKIE_OPTIONS } from "@/app/_lib/room-cookie";
import { closeRoomSchema, createRoomSchema, voteRoomSchema } from "@/app/_lib/room-schemas";
import { PROFILE_HREF } from "@/components/account/routes";
import { NEW_ROOM_HREF, roomHref } from "@/components/navigation/routes";
import type {
  CloseRoomActionResult,
  CloseRoomInput,
  CreateRoomActionResult,
  CreateRoomInput,
  VoteRoomActionResult,
  VoteRoomInput,
} from "@/components/room/types";
import { auth } from "@/composition/auth";
import { clientIpFromHeaders, rateLimiters, useCases } from "@/composition/container";

const loginUrl = (callbackPath: string) => `/login?callbackUrl=${encodeURIComponent(callbackPath)}`;

/** Borrado de salas viejas por uso (no hay tarea programada). Un fallo aquí no afecta a quien actuó. */
function purgeOldRoomsLater() {
  after(async () => {
    try {
      await useCases.purgeRooms();
    } catch {
      console.error("No se pudieron borrar las salas viejas.");
    }
  });
}

export async function createRoomAction(input: CreateRoomInput): Promise<CreateRoomActionResult> {
  const parsed = createRoomSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const session = await auth();
  if (!session?.user.id) {
    redirect(loginUrl(NEW_ROOM_HREF));
  }

  const limit = await rateLimiters.roomCreate.limit(`user:${session.user.id}`);
  if (!limit.success) {
    return { ok: false, error: "rate_limited" };
  }

  const result = await useCases.createRoom({ userId: session.user.id, slugs: parsed.data.slugs });
  if (result.ok) {
    revalidatePath(PROFILE_HREF);
    purgeOldRoomsLater();
  }
  return result;
}

/** Vota o cambia el voto. No exige sesión: a un invitado lo reconoce su cookie. */
export async function voteRoomAction(input: VoteRoomInput): Promise<VoteRoomActionResult> {
  const parsed = voteRoomSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const limit = await rateLimiters.roomVote.limit(clientIpFromHeaders(await headers()));
  if (!limit.success) {
    return { ok: false, error: "rate_limited" };
  }

  const session = await auth();
  const cookieStore = await cookies();
  const result = await useCases.voteRoom({
    token: parsed.data.token,
    nickname: parsed.data.nickname ?? null,
    selected: parsed.data.selected,
    userId: session?.user.id || null,
    guestSecret: cookieStore.get(GUEST_COOKIE)?.value ?? null,
  });
  if (!result.ok) {
    return result;
  }

  if (result.guestSecret) {
    cookieStore.set(GUEST_COOKIE, result.guestSecret, GUEST_COOKIE_OPTIONS);
  }
  purgeOldRoomsLater();
  // Se arma a mano: el secreto del invitado nunca viaja en la respuesta.
  return { ok: true, snapshot: result.snapshot, viewer: result.viewer };
}

export async function closeRoomAction(input: CloseRoomInput): Promise<CloseRoomActionResult> {
  const parsed = closeRoomSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const session = await auth();
  if (!session?.user.id) {
    redirect(loginUrl(roomHref(parsed.data.token)));
  }

  const result = await useCases.closeRoom(session.user.id, parsed.data.token);
  if (result.ok) {
    revalidatePath(PROFILE_HREF);
  }
  return result;
}
