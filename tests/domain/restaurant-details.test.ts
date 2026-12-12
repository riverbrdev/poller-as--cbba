import { describe, expect, it } from "vitest";
import { validateRestaurantDetails } from "@/domain/restaurant/details";

const valid = { name: "Pollos Copacabana", zone: "Centro", address: "Av. Ayacucho 123", mapsUrl: "" };

const errorOf = (overrides: Partial<Record<keyof typeof valid, string>>) => {
  const result = validateRestaurantDetails({ ...valid, ...overrides });
  return result.ok ? null : result.error;
};

describe("validateRestaurantDetails", () => {
  it("normaliza espacios y guarda el enlace vacío como null", () => {
    expect(
      validateRestaurantDetails({ name: "  Pollos   Copacabana ", zone: "Centro", address: " Av.  Ayacucho 123 ", mapsUrl: "  " }),
    ).toEqual({
      ok: true,
      details: { name: "Pollos Copacabana", zone: "Centro", address: "Av. Ayacucho 123", mapsUrl: null },
    });
  });

  it("limita el nombre a 2–80 caracteres, con al menos 2 letras o números", () => {
    expect(errorOf({ name: "a" })).toBe("invalid_name");
    expect(errorOf({ name: "Ño" })).toBeNull();
    expect(errorOf({ name: "a".repeat(80) })).toBeNull();
    expect(errorOf({ name: "a".repeat(81) })).toBe("invalid_name");
    expect(errorOf({ name: "   " })).toBe("invalid_name");
    expect(errorOf({ name: "¡¿!?...a" })).toBe("invalid_name");
  });

  it("limita la dirección a 5–160 caracteres", () => {
    expect(errorOf({ address: "Av. " })).toBe("invalid_address");
    expect(errorOf({ address: "Av. 1" })).toBeNull();
    expect(errorOf({ address: "a".repeat(160) })).toBeNull();
    expect(errorOf({ address: "a".repeat(161) })).toBe("invalid_address");
  });

  it("rechaza una zona fuera de la lista", () => {
    expect(errorOf({ zone: "Quillacollo" })).toBe("invalid_zone");
  });

  it.each([
    "https://maps.app.goo.gl/YTtH4iUrwjWZrHTWA",
    "https://goo.gl/maps/abc123",
    "https://maps.google.com/?q=-17.39,-66.15",
    "https://www.google.com/maps/place/Lolo+Chicken",
    "https://google.com/maps?q=lolo",
    "https://www.google.com.bo/maps/place/Lolo",
  ])("acepta %s", (mapsUrl) => {
    expect(errorOf({ mapsUrl })).toBeNull();
  });

  it.each([
    "http://maps.app.goo.gl/YTtH4iUrwjWZrHTWA",
    "https://google.com.malo.com/maps",
    "https://google.com@malo.com/maps",
    "https://usuario:clave@google.com/maps",
    "https://google.com/search?q=/maps",
    "https://google.com/mapsfalso",
    "https://goo.gl/otra-cosa",
    "https://malo.com/?u=https://maps.app.goo.gl/x",
    "javascript:alert(1)",
    "maps.app.goo.gl/x",
    `https://maps.app.goo.gl/${"a".repeat(500)}`,
  ])("rechaza %s", (mapsUrl) => {
    expect(errorOf({ mapsUrl })).toBe("invalid_maps_url");
  });
});
