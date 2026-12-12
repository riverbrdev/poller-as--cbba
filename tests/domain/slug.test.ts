import { describe, expect, it } from "vitest";
import { MAX_SLUG_CANDIDATES, slugCandidates, toSlug } from "@/domain/restaurant/slug";

describe("toSlug", () => {
  it.each([
    ["Lolo Chicken", "lolo-chicken"],
    ["Chicken's Kingdom", "chickens-kingdom"],
    ["Chester's Fried Chicken", "chesters-fried-chicken"],
    ["Pollos Vizzio's", "pollos-vizzios"],
    ["Pollería El Ñandú", "polleria-el-nandu"],
    ["  Pollos   & Más!  ", "pollos-mas"],
  ])("%s → %s", (name, slug) => {
    expect(toSlug(name)).toBe(slug);
  });
});

describe("slugCandidates", () => {
  it("prueba el nombre, luego con la zona y luego numerado, hasta el máximo", () => {
    const candidates = slugCandidates("Vizzio's", "Sur");

    expect(candidates.slice(0, 4)).toEqual(["vizzios", "vizzios-sur", "vizzios-sur-2", "vizzios-sur-3"]);
    expect(candidates).toHaveLength(MAX_SLUG_CANDIDATES);
    expect(new Set(candidates).size).toBe(MAX_SLUG_CANDIDATES);
  });
});
