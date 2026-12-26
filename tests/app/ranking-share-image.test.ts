import { describe, expect, it } from "vitest";
import { HOME_METADATA, rankingMetadata } from "@/app/_lib/seo";

describe("imagen para compartir", () => {
  it.each([
    ["chicken", "/ranking/opengraph-image"],
    ["burger", "/ranking/hamburguesas/opengraph-image"],
    ["pizza", "/ranking/pizzas/opengraph-image"],
  ] as const)("el ranking de %s usa la suya", (category, url) => {
    const metadata = rankingMetadata(category);
    expect(metadata.openGraph?.images).toEqual([expect.objectContaining({ url })]);
    expect(metadata.twitter?.images).toEqual([url]);
  });

  it("la portada no cambia", () => {
    expect(HOME_METADATA.twitter?.images).toEqual(["/opengraph-image"]);
  });
});
