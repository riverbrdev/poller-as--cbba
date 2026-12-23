import { describe, expect, it } from "vitest";
import { getRaffleNoticeContent, isFromRaffle, RAFFLE_HOME_HREF, RAFFLE_RANKING_HREF } from "@/components/raffle/notice-state";
import { raffleNoticeText } from "@/components/raffle/raffle-notice";

describe("isFromRaffle", () => {
  it("acepta solo el valor exacto", () => {
    expect(isFromRaffle("sorteo")).toBe(true);
    expect(isFromRaffle("Sorteo")).toBe(false);
    expect(isFromRaffle("https://evil.example")).toBe(false);
    expect(isFromRaffle(["sorteo", "x"])).toBe(false);
    expect(isFromRaffle(undefined)).toBe(false);
  });
});

describe("getRaffleNoticeContent", () => {
  it("indica qué falta", () => {
    expect(getRaffleNoticeContent(false, false, false)).toEqual({ kind: "pending", missing: "both" });
    expect(getRaffleNoticeContent(false, true, false)).toEqual({ kind: "pending", missing: "rate" });
    expect(getRaffleNoticeContent(true, false, true)).toEqual({ kind: "pending", missing: "comment" });
  });

  it("confirmada: éxito solo si viene del sorteo", () => {
    expect(getRaffleNoticeContent(true, true, true)).toEqual({ kind: "success" });
    expect(getRaffleNoticeContent(true, true, false)).toBeNull();
  });
});

describe("textos y destinos", () => {
  it("arma el texto de la franja", () => {
    expect(raffleNoticeText({ kind: "pending", missing: "comment" })).toBe("Sorteo: te falta dejar tu comentario");
    expect(raffleNoticeText({ kind: "success" })).toBe("¡Listo! Tu participación ya cuenta");
  });

  it("el destino de vuelta es fijo", () => {
    expect(RAFFLE_HOME_HREF).toBe("/sorteo");
    expect(RAFFLE_RANKING_HREF).toBe("/ranking?from=sorteo");
  });
});
