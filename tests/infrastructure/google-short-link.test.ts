import { describe, expect, it, vi } from "vitest";
import { createGoogleShortLinkResolver } from "@/infrastructure/maps/google-short-link";

const redirect = (location: string) => new Response(null, { status: 302, headers: { location } });

describe("enlace corto de Google Maps", () => {
  it("hace una sola petición a maps.app.goo.gl y no sigue la redirección", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => redirect("https://www.google.com/maps?q=1,2"));
    const timeout = vi.spyOn(AbortSignal, "timeout");

    expect(await createGoogleShortLinkResolver(fetchFn).resolve("AbC_1-2")).toBe("https://www.google.com/maps?q=1,2");

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, options] = fetchFn.mock.calls[0]!;
    expect(url).toBe("https://maps.app.goo.gl/AbC_1-2");
    expect(options).toMatchObject({ redirect: "manual", cache: "no-store" });
    expect(timeout).toHaveBeenCalledWith(5000);
    timeout.mockRestore();
  });

  it("sin redirección devuelve null y no lee el cuerpo", async () => {
    const response = new Response("<html></html>", { status: 200, headers: { location: "https://x.test" } });
    const text = vi.spyOn(response, "text");
    expect(await createGoogleShortLinkResolver(async () => response).resolve("abc")).toBeNull();
    expect(text).not.toHaveBeenCalled();
  });

  it.each(["", "../x", "a/b", "a?b=1", "@evil.example", "a.b"])("no pide nada con el código %j", async (code) => {
    const fetchFn = vi.fn<typeof fetch>();
    expect(await createGoogleShortLinkResolver(fetchFn).resolve(code)).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
