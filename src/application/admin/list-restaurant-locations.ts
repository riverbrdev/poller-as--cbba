import type {
  RestaurantLocationListItem,
  RestaurantLocationRepository,
} from "@/application/ports/restaurant-location-repository";
import type { GetAdminAccess } from "@/application/raffle/admin-guard";

export type ListRestaurantLocationsResult =
  | { ok: false; error: "forbidden" }
  | { ok: true; restaurants: RestaurantLocationListItem[] };

export function createListRestaurantLocations(deps: {
  locations: RestaurantLocationRepository;
  getAdminAccess: GetAdminAccess;
}) {
  return async function listRestaurantLocations(actorId: string): Promise<ListRestaurantLocationsResult> {
    const access = await deps.getAdminAccess(actorId);
    if (!access.ok) return { ok: false, error: "forbidden" };
    return { ok: true, restaurants: await deps.locations.listAll() };
  };
}
