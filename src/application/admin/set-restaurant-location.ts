import type { RestaurantLocationRepository } from "@/application/ports/restaurant-location-repository";
import type { GetAdminAccess } from "@/application/raffle/admin-guard";
import { type Coordinates, isInCochabamba } from "@/domain/restaurant/location";

export type SetRestaurantLocationResult =
  | { ok: true }
  | { ok: false; error: "forbidden" | "outside_area" | "not_found" };

export function createSetRestaurantLocation(deps: {
  locations: RestaurantLocationRepository;
  getAdminAccess: GetAdminAccess;
}) {
  return async function setRestaurantLocation(
    actorId: string,
    input: { restaurantId: string; location: Coordinates },
  ): Promise<SetRestaurantLocationResult> {
    const access = await deps.getAdminAccess(actorId);
    if (!access.ok) return { ok: false, error: "forbidden" };
    if (!isInCochabamba(input.location)) return { ok: false, error: "outside_area" };

    const updated = await deps.locations.update(input.restaurantId, input.location);
    return updated ? { ok: true } : { ok: false, error: "not_found" };
  };
}
