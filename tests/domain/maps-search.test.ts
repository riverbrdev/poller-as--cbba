import { describe, expect, it } from "vitest";
import { mapsSearchUrl } from "@/domain/restaurant/maps-search";

describe("mapsSearchUrl", () => {
  it("busca nombre, dirección y ciudad, con los caracteres especiales codificados", () => {
    const url = new URL(mapsSearchUrl("Pollos Ñandú & Cía #1", "Av. América 100"));

    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/search/");
    expect(url.searchParams.get("api")).toBe("1");
    expect(url.searchParams.get("query")).toBe("Pollos Ñandú & Cía #1, Av. América 100, Cochabamba");
    expect(url.hash).toBe("");
  });
});
