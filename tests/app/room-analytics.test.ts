import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { roomGuardScript } from "@/app/_components/google-analytics";
import { hasRoomToken } from "@/app/_lib/analytics";

const TOKEN = "AbCdEfGhIjKlMnOpQrStUv";

describe("token de sala fuera de la analítica", () => {
  it("reconoce la sala, su imagen, su API y el callbackUrl codificado", () => {
    for (const url of [
      `https://x.bo/sala/${TOKEN}`,
      `/sala/${TOKEN}/opengraph-image`,
      `https://x.bo/login?callbackUrl=%2Fsala%2F${TOKEN}`,
    ]) {
      expect(hasRoomToken(url)).toBe(true);
    }
    for (const url of ["/sala", "/sala/nueva", "/login?callbackUrl=%2Fsala%2Fnueva", "/ranking"]) {
      expect(hasRoomToken(url)).toBe(false);
    }
  });

  it("apaga GA antes de que la ruta cambie y no la vuelve a encender", () => {
    const seen: unknown[] = [];
    const window: Record<string, unknown> = {};
    const history = {
      pushState: () => seen.push(window["ga-disable-G-TEST"]),
      replaceState: () => {},
    };
    runInNewContext(roomGuardScript("G-TEST"), {
      window,
      history,
      location: { href: "https://x.bo/" },
      document: { referrer: "" },
      addEventListener: () => {},
    });
    expect(window["ga-disable-G-TEST"]).toBeUndefined();

    const push = history.pushState as unknown as (state: null, title: string, url: string) => void;
    push.call(history, null, "", `/sala/${TOKEN}`);
    push.call(history, null, "", "/ranking");
    expect(seen).toEqual([true, true]);
  });
});
