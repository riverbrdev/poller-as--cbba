import { describe, expect, it } from "vitest";
import { normalizedNameKey } from "@/domain/restaurant/similar-name";

describe("normalizedNameKey", () => {
  it.each(["Pollos Vizzio's", "vizzios", "POLLOS VIZZIOS", "Pollería Vizzio’s"])("«%s» da la misma clave", (name) => {
    expect(normalizedNameKey(name)).toBe("vizzios");
  });

  it("no queda vacía si el nombre solo tiene palabras genéricas", () => {
    expect(normalizedNameKey("Pollo")).toBe("pollo");
    expect(normalizedNameKey("El Pollo")).toBe("elpollo");
  });
});
