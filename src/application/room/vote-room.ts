import type { RoomRepository, RoomSecrets } from "@/application/ports/room-repository";
import type { UserRepository } from "@/application/ports/user-repository";
import {
  ROOM_MAX_OPTIONS,
  creatorNickname,
  isGuestSecret,
  isRoomExpiredForGood,
  isRoomToken,
  validateGuestNickname,
} from "@/domain/room/room";
import { toSnapshot, toViewer } from "./to-dto";
import type { RoomSnapshot, RoomViewer, VoteRoomError } from "./types";
import { viewerKeyHash, type RoomIdentity } from "./viewer-key";

export type VoteRoomInput = RoomIdentity & { token: string; nickname: string | null; selected: string[] };

export type VoteRoomResult =
  | {
      ok: true;
      snapshot: RoomSnapshot;
      viewer: RoomViewer;
      /** Secreto para la cookie del invitado (null para quien creó la sala). Nunca se devuelve al cliente. */
      guestSecret: string | null;
    }
  | { ok: false; error: VoteRoomError };

export function createVoteRoom(deps: {
  users: UserRepository;
  rooms: RoomRepository;
  secrets: RoomSecrets;
  now: () => Date;
}) {
  async function creatorNicknameOf(creatorId: string): Promise<string | null> {
    const user = await deps.users.findById(creatorId);
    return user?.username ? creatorNickname(user.username) : null;
  }

  return async function voteRoom(input: VoteRoomInput): Promise<VoteRoomResult> {
    const { token, userId } = input;
    if (!isRoomToken(token)) return { ok: false, error: "not_found" };
    const room = await deps.rooms.findByToken(token);
    if (!room || isRoomExpiredForGood(room, deps.now())) return { ok: false, error: "not_found" };

    const isCreator = userId === room.creatorId;
    const guestSecret = isCreator
      ? null
      : isGuestSecret(input.guestSecret)
        ? input.guestSecret
        : deps.secrets.newGuestSecret();

    let nickname: string | null = null;
    if (isCreator) {
      nickname = await creatorNicknameOf(room.creatorId);
    } else if (input.nickname?.trim()) {
      const validation = validateGuestNickname(input.nickname);
      if (!validation.valid) return { ok: false, error: "nickname_invalid" };
      nickname = validation.nickname;
    }

    const slugs = [...new Set(input.selected)];
    if (slugs.length === 0 || slugs.length > ROOM_MAX_OPTIONS) return { ok: false, error: "option_unavailable" };

    const identity = { userId, guestSecret };
    const keyHash = viewerKeyHash(deps.secrets, token, room, identity) as string;
    const outcome = await deps.rooms.vote({ token, keyHash, nickname, slugs });
    if (outcome !== "ok") return { ok: false, error: outcome };

    const updated = await deps.rooms.findByToken(token);
    if (!updated) return { ok: false, error: "not_found" };
    return {
      ok: true,
      snapshot: toSnapshot(updated, deps.now()),
      viewer: toViewer(updated, userId, keyHash),
      guestSecret,
    };
  };
}
