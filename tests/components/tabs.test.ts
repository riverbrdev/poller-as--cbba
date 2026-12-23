import { describe, expect, it } from "vitest";
import { CHRISTMAS_HREF, HOME_HREF, RANKING_HREF } from "@/components/navigation/routes";
import { filterSeasonalTabs } from "@/components/navigation/tabs";

const TABS = [{ href: HOME_HREF }, { href: RANKING_HREF }, { href: CHRISTMAS_HREF }];

describe("filterSeasonalTabs", () => {
  it("deja todas las pestañas dentro de temporada", () => {
    expect(filterSeasonalTabs(TABS, true)).toEqual(TABS);
  });

  it("oculta solo Navidad fuera de temporada", () => {
    expect(filterSeasonalTabs(TABS, false).map((tab) => tab.href)).toEqual([HOME_HREF, RANKING_HREF]);
  });
});
