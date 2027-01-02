export type FriendshipState = "none" | "incoming" | "outgoing" | "friend";
export type FriendshipOperation = "send" | "accept" | "reject" | "cancel" | "remove";
export type FriendshipList = "friends" | "requests" | "search";

/** Datos públicos mínimos: nunca devuelve información privada de la cuenta. */
export type FriendshipPerson = { username: string; state: FriendshipState };
export type FriendshipPage = { people: FriendshipPerson[]; hasMore: boolean };

export interface FriendshipRepository {
  getState(viewerId: string, targetId: string): Promise<FriendshipState>;
  loadPage(input: { viewerId: string; listing?: { list: FriendshipList; query: string; offset: number; limit: number } }): Promise<{ incoming: number; page: FriendshipPage } | null>;
  countIncoming(viewerId: string): Promise<number>;
  /** Ejecuta únicamente una transición válida y de forma atómica, incluyendo la autorización por dirección. */
  mutate(viewerId: string, targetId: string, operation: FriendshipOperation): Promise<boolean>;
}
