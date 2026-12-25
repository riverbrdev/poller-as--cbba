import { describe, expect, it } from "vitest";
import { rankingHref, restaurantHref } from "@/components/navigation/routes";

describe("rutas por comida", () => {
  it("cada comida tiene su ranking y pollo conserva /ranking", () => {
    expect(rankingHref("chicken")).toBe("/ranking");
    expect(rankingHref("burger")).toBe("/ranking/hamburguesas");
    expect(rankingHref("pizza")).toBe("/ranking/pizzas");
  });

  it("las pollerías conservan su link y las demás van a /local", () => {
    expect(restaurantHref({ category: "chicken", slug: "vizzios" })).toBe("/polleria/vizzios");
    expect(restaurantHref({ category: "burger", slug: "pepones" })).toBe("/local/pepones");
    expect(restaurantHref({ category: "pizza", slug: "bricks" })).toBe("/local/bricks");
  });
});
