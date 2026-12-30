import type { FoodCategory } from "@/domain/restaurant/category";

export type RoomOptionRecord = {
  slug: string;
  name: string;
  zone: string;
  category: FoodCategory;
  photoUrl: string | null;
  mapsUrl: string | null;
  /** false si el local se ocultó después de crear la sala. */
  available: boolean;
};

export type RoomParticipantRecord = { keyHash: string; nickname: string; selected: string[] };

export type RoomRecord = {
  creatorId: string;
  createdAt: Date;
  expiresAt: Date;
  closedAt: Date | null;
  /** En el orden en que se eligieron. */
  options: RoomOptionRecord[];
  /** En el orden en que entraron. */
  participants: RoomParticipantRecord[];
};

export type MyRoomRecord = {
  token: string;
  createdAt: Date;
  expiresAt: Date;
  closedAt: Date | null;
  optionNames: string[];
  participantCount: number;
};

export type NewRoom = { token: string; creatorId: string; restaurantIds: string[] };

export type CreateRoomRepositoryResult =
  | { ok: true }
  | { ok: false; reason: "too_many_rooms" | "restaurant_unavailable" };

export type RoomVote = {
  token: string;
  keyHash: string;
  /** null: conserva el apodo que ya tenía quien vota. */
  nickname: string | null;
  slugs: string[];
};

export type RoomVoteOutcome =
  | "ok"
  | "not_found"
  | "closed"
  | "full"
  | "nickname_required"
  | "nickname_taken"
  | "option_unavailable";

/** Puerto: lo implementa infrastructure/. */
export interface RoomRepository {
  /** Atómico: no deja pasar de 3 salas abiertas ni con creaciones simultáneas. */
  create(room: NewRoom): Promise<CreateRoomRepositoryResult>;
  findByToken(token: string): Promise<RoomRecord | null>;
  /** Atómico: respeta el cierre, el tope de personas y el apodo único. Reemplaza las marcas anteriores. */
  vote(vote: RoomVote): Promise<RoomVoteOutcome>;
  /** Cierra la sala si es de `creatorId` y sigue abierta; si no, no hace nada. */
  close(token: string, creatorId: string): Promise<void>;
  /** De la más nueva a la más antigua. */
  listByCreator(creatorId: string): Promise<MyRoomRecord[]>;
  /** Borra las salas que se cerraron o vencieron antes de `cutoff`. */
  deleteFinishedBefore(cutoff: Date): Promise<void>;
}

/** Puerto: aleatoriedad y hash de las salas. */
export interface RoomSecrets {
  newToken(): string;
  newGuestSecret(): string;
  /** Marca que reconoce a un participante dentro de una sala; no sirve para enlazar salas. */
  keyHash(token: string, secret: string): string;
}
