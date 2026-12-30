// Lo que sale hacia la pantalla. Sin ids, key_hash ni creatorId.
import type { FoodCategory } from "@/domain/restaurant/category";
import type { RoomStatus } from "@/domain/room/room";

export type RoomOption = {
  slug: string;
  name: string;
  zone: string;
  category: FoodCategory;
  photoUrl: string | null;
  mapsUrl: string | null;
  available: boolean;
  /** Apodos de quienes marcaron el local; la cantidad es `voters.length`. */
  voters: string[];
};

export type RoomSnapshot = {
  status: RoomStatus;
  /** ISO 8601. */
  expiresAt: string;
  participantCount: number;
  isFull: boolean;
  options: RoomOption[];
  /** Slugs ganadores (varios = empate). Vacío con la sala abierta o sin votos. */
  winners: string[];
};

export type RoomViewer = { isCreator: boolean; nickname: string | null; selected: string[] };

export type MyRoom = {
  token: string;
  status: RoomStatus;
  /** ISO 8601. */
  createdAt: string;
  optionNames: string[];
  participantCount: number;
};

export type CreateRoomError = "username_required" | "invalid_options" | "restaurant_unavailable" | "too_many_rooms";

export type VoteRoomError =
  | "not_found"
  | "closed"
  | "full"
  | "nickname_required"
  | "nickname_invalid"
  | "nickname_taken"
  | "option_unavailable";
