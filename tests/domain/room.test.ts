import { describe, expect, it } from "vitest";
import {
  creatorNickname,
  isGuestSecret,
  isRoomExpiredForGood,
  isRoomToken,
  isValidOptionSelection,
  pickRandomOptions,
  roomStatus,
  roomWinners,
  validateGuestNickname,
} from "@/domain/room/room";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-30T12:00:00Z");
const at = (days: number) => new Date(now.getTime() + days * DAY);

describe("apodo de invitado", () => {
  it.each(["Ja", "Ana Pérez", "x".repeat(20), "🍗🍗", "José_99"])("acepta %j", (value) => {
    expect(validateGuestNickname(value)).toEqual({ valid: true, nickname: value });
  });

  it("recorta y junta espacios", () => {
    expect(validateGuestNickname("  Ana    Paz  ")).toEqual({ valid: true, nickname: "Ana Paz" });
  });

  it.each([
    "",
    "a",
    "  a  ",
    "x".repeat(21),
    "@pepe",
    "  @pepe",
    "＠pepe",
    "pepe@",
    "pe@pe",
    "pe﹫pe",
    "Ana, Luis",
    "Ana，Luis",
    "Ana、Luis",
    "Ana﹐Luis",
    "Ana﹑Luis",
    "Ana､Luis",
    "Ana،Luis",
    "Ana‚Luis",
    ",Ana",
    "Ana,",
    "an\u0000a",
    "an\na",
    "an\u200Ba",
    "\u200B\u200B",
    "an\u202Ea",
    "\u3164\u3164",
    "\u2800\u2800",
  ])("rechaza %j", (value) => {
    expect(validateGuestNickname(value)).toEqual({ valid: false });
  });

  it("quien crea usa su @usuario", () => {
    expect(creatorNickname("berni")).toBe("@berni");
  });
});

describe("secretos", () => {
  it("solo acepta 22 caracteres base64url", () => {
    expect(isRoomToken("AbC_-0123456789abcdefg")).toBe(true);
    expect(isRoomToken("corto")).toBe(false);
    expect(isRoomToken(undefined)).toBe(false);
    expect(isGuestSecret("user:00000000-0000-000")).toBe(false);
  });
});

describe("estado y conservación", () => {
  it("está abierta hasta que vence o se cierra", () => {
    expect(roomStatus({ expiresAt: at(1), closedAt: null }, now)).toBe("open");
    expect(roomStatus({ expiresAt: now, closedAt: null }, now)).toBe("closed");
    expect(roomStatus({ expiresAt: at(1), closedAt: at(-0.1) }, now)).toBe("closed");
  });

  it("se borra pasados 7 días de cerrada o vencida", () => {
    expect(isRoomExpiredForGood({ expiresAt: at(-6.9), closedAt: null }, now)).toBe(false);
    expect(isRoomExpiredForGood({ expiresAt: at(-7.1), closedAt: null }, now)).toBe(true);
    expect(isRoomExpiredForGood({ expiresAt: at(-6.5), closedAt: at(-7.1) }, now)).toBe(true);
    expect(isRoomExpiredForGood({ expiresAt: at(1), closedAt: null }, now)).toBe(false);
  });
});

describe("locales de la sala", () => {
  it("exige de 2 a 6 distintos", () => {
    expect(isValidOptionSelection(["a", "b"])).toBe(true);
    expect(isValidOptionSelection(["a", "b", "c", "d", "e", "f"])).toBe(true);
    expect(isValidOptionSelection(["a"])).toBe(false);
    expect(isValidOptionSelection(["a", "a"])).toBe(false);
    expect(isValidOptionSelection(["a", "b", "c", "d", "e", "f", "g"])).toBe(false);
  });

  it("elige al azar sin repetir", () => {
    expect(pickRandomOptions(["a", "b", "c"], 2, () => 0)).toEqual(["a", "b"]);
    expect(pickRandomOptions(["a", "b", "c"], 3, (max) => max - 1)).toEqual(["c", "b", "a"]);
    expect(pickRandomOptions(["a", "b"], 6, () => 0)).toEqual(["a", "b"]);
  });
});

describe("ganadores", () => {
  const tally = (slug: string, voteCount: number, available = true) => ({ slug, voteCount, available });

  it("gana el que tiene más marcas", () => {
    expect(roomWinners([tally("a", 1), tally("b", 3)])).toEqual(["b"]);
  });

  it("devuelve todos los empatados", () => {
    expect(roomWinners([tally("a", 2), tally("b", 2), tally("c", 1)])).toEqual(["a", "b"]);
  });

  it("un local oculto no gana", () => {
    expect(roomWinners([tally("a", 5, false), tally("b", 1)])).toEqual(["b"]);
  });

  it("sin marcas no hay ganador", () => {
    expect(roomWinners([tally("a", 0), tally("b", 0)])).toEqual([]);
    expect(roomWinners([tally("a", 2, false)])).toEqual([]);
  });
});
