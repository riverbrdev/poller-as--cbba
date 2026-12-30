// Contratos de las salas para la pantalla (specs/007-group-rooms/contracts/rooms.md).
import type { CreateRoomError, MyRoom, RoomSnapshot, RoomViewer, VoteRoomError } from "@/application/room/types";
import type { FoodCategory } from "@/domain/restaurant/category";

export type { CreateRoomError, MyRoom, RoomOption, RoomSnapshot, RoomViewer, VoteRoomError } from "@/application/room/types";
export type { RoomStatus } from "@/domain/room/room";

/** Local que se puede poner en una sala (formulario de creación). */
export type RoomCandidate = {
  slug: string;
  name: string;
  zone: string;
  category: FoodCategory;
  photoUrl: string | null;
  isFavorite: boolean;
};

export type CreateRoomInput = { slugs: string[] };
export type CreateRoomActionResult =
  | { ok: true; token: string }
  | { ok: false; error: "too_many_rooms"; openRooms: MyRoom[] }
  | { ok: false; error: Exclude<CreateRoomError, "too_many_rooms"> | "invalid_input" | "rate_limited" };

export type VoteRoomInput = {
  token: string;
  /** Obligatorio la primera vez de un invitado; quien creó la sala no lo manda. */
  nickname?: string;
  selected: string[];
};
export type VoteRoomActionResult =
  | { ok: true; snapshot: RoomSnapshot; viewer: RoomViewer }
  | { ok: false; error: VoteRoomError | "invalid_input" | "rate_limited" };

export type CloseRoomInput = { token: string };
export type CloseRoomActionResult =
  | { ok: true; snapshot: RoomSnapshot }
  | { ok: false; error: "not_found" | "invalid_input" };

export type CreateRoom = (input: CreateRoomInput) => Promise<CreateRoomActionResult>;
export type VoteRoom = (input: VoteRoomInput) => Promise<VoteRoomActionResult>;
export type CloseRoom = (input: CloseRoomInput) => Promise<CloseRoomActionResult>;
