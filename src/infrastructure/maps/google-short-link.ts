import type { MapsLinkResolver } from "@/application/ports/maps-link-resolver";

const SHORT_LINK_ORIGIN = "https://maps.app.goo.gl";
const TIMEOUT_MS = 5000;
const CODE = /^[A-Za-z0-9_-]+$/;

/**
 * Anti-SSRF: el host es fijo y solo entra el código. Una sola petición, sin seguir la redirección
 * y sin leer el cuerpo: únicamente la cabecera `Location`.
 */
export function createGoogleShortLinkResolver(fetchFn: typeof fetch = fetch): MapsLinkResolver {
  return {
    async resolve(code) {
      if (!CODE.test(code)) return null;
      const response = await fetchFn(`${SHORT_LINK_ORIGIN}/${code}`, {
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      await response.body?.cancel();
      const isRedirect = response.status >= 300 && response.status < 400;
      return isRedirect ? response.headers.get("location") : null;
    },
  };
}
