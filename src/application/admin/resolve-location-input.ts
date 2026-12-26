import type { MapsLinkResolver } from "@/application/ports/maps-link-resolver";
import type { GetAdminAccess } from "@/application/raffle/admin-guard";
import { type Coordinates, parseLocationInput } from "@/domain/restaurant/location";

export type ResolveLocationInputResult =
  | { ok: true; location: Coordinates }
  | { ok: false; error: "forbidden" | "unreadable" | "link_without_point" | "link_unavailable" };

const LINK = /^https?:\/\//i;

/** Lee lo que pega el admin. No guarda nada: solo devuelve el punto para que lo confirme. */
export function createResolveLocationInput(deps: { links: MapsLinkResolver; getAdminAccess: GetAdminAccess }) {
  return async function resolveLocationInput(actorId: string, text: string): Promise<ResolveLocationInputResult> {
    const access = await deps.getAdminAccess(actorId);
    if (!access.ok) return { ok: false, error: "forbidden" };

    const input = parseLocationInput(text);
    if (input.kind === "coordinates") return { ok: true, location: input.location };
    if (input.kind === "unreadable") {
      return { ok: false, error: LINK.test(text.trim()) ? "link_without_point" : "unreadable" };
    }

    let target: string | null;
    try {
      target = await deps.links.resolve(input.code);
    } catch {
      return { ok: false, error: "link_unavailable" };
    }
    // El destino se analiza como texto; si es otro enlace corto, no se sigue.
    const resolved = target === null ? null : parseLocationInput(target);
    return resolved?.kind === "coordinates"
      ? { ok: true, location: resolved.location }
      : { ok: false, error: "link_without_point" };
  };
}
