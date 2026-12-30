import type { RestaurantRepository } from "@/application/ports/restaurant-repository";
import type { RoomRepository, RoomSecrets } from "@/application/ports/room-repository";
import type { UserRepository } from "@/application/ports/user-repository";
import { isValidOptionSelection } from "@/domain/room/room";
import { toMyRooms } from "./to-dto";
import type { CreateRoomError, MyRoom } from "./types";

export type CreateRoomInput = { userId: string; slugs: string[] };

export type CreateRoomResult =
  | { ok: true; token: string }
  | { ok: false; error: "too_many_rooms"; openRooms: MyRoom[] }
  | { ok: false; error: Exclude<CreateRoomError, "too_many_rooms"> };

export function createCreateRoom(deps: {
  users: UserRepository;
  restaurants: RestaurantRepository;
  rooms: RoomRepository;
  secrets: RoomSecrets;
  now: () => Date;
}) {
  return async function createRoom({ userId, slugs }: CreateRoomInput): Promise<CreateRoomResult> {
    const user = await deps.users.findById(userId);
    if (!user?.username) return { ok: false, error: "username_required" };
    if (!isValidOptionSelection(slugs)) return { ok: false, error: "invalid_options" };

    const active = new Map((await deps.restaurants.listActive()).map((r) => [r.slug, r.id]));
    const restaurantIds = slugs.flatMap((slug) => active.get(slug) ?? []);
    if (restaurantIds.length !== slugs.length) return { ok: false, error: "restaurant_unavailable" };

    const token = deps.secrets.newToken();
    const created = await deps.rooms.create({ token, creatorId: user.id, restaurantIds });
    if (created.ok) return { ok: true, token };
    if (created.reason === "restaurant_unavailable") return { ok: false, error: "restaurant_unavailable" };

    const mine = toMyRooms(await deps.rooms.listByCreator(user.id), deps.now());
    return { ok: false, error: "too_many_rooms", openRooms: mine.filter((room) => room.status === "open") };
  };
}
