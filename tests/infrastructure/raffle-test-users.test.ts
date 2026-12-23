import { describe, expect, it } from "vitest";
import { normalizeFullName } from "../../src/domain/raffle/full-name";
import { normalizeBolivianMobile } from "../../src/domain/raffle/phone";
import { RAFFLE_CLOSES_AT, RAFFLE_STARTS_AT } from "../../src/domain/raffle/window";
import { checkDbHost } from "../../src/infrastructure/db/safe-host";
import {
  MAX_TEST_USERS,
  commentFor,
  instantInWindow,
  isTestUserEmail,
  parseCount,
  profileFor,
  testEmail,
  testFullName,
  testPhone,
  testUsername,
} from "../../src/infrastructure/db/seed/raffle-test-data";

const numbers = Array.from({ length: MAX_TEST_USERS }, (_, i) => i + 1);

describe("datos de prueba del sorteo", () => {
  it("nombres y celulares son válidos y repetibles", () => {
    for (const n of numbers) {
      expect(normalizeFullName(testFullName(n))).toBe(testFullName(n));
      expect(normalizeBolivianMobile(testPhone(n))).toBe(testPhone(n));
      expect(testPhone(n)).toBe(testPhone(n));
    }
  });

  it("los celulares no se repiten y hay nombres con tilde o ñ", () => {
    expect(new Set(numbers.map(testPhone)).size).toBe(MAX_TEST_USERS);
    expect(numbers.some((n) => /[áéíóúñÑ]/.test(testFullName(n)))).toBe(true);
  });

  it("correo y usuario siguen el formato esperado", () => {
    expect(testEmail(7)).toBe("sorteo-test-7@example.test");
    expect(testUsername(7)).toBe("sorteotest7");
    expect(testUsername(MAX_TEST_USERS)).toMatch(/^[a-zA-Z0-9_]{3,20}$/);
  });

  it("isTestUserEmail solo acepta el formato numérico exacto", () => {
    expect(isTestUserEmail("sorteo-test-12@example.test")).toBe(true);
    expect(isTestUserEmail(testEmail(500))).toBe(true);
    for (const bad of [
      "sorteo-test-juan@example.test",
      "sorteo-test-1@example.test.evil",
      "x-sorteo-test-1@example.test",
      "sorteo-test-@example.test",
      "sorteo-test-1@example.test\n",
    ]) {
      expect(isTestUserEmail(bad)).toBe(false);
    }
  });

  it("reparte 60/20/10/10 en 150 usuarios", () => {
    const counts = { confirmed: 0, no_comment: 0, hidden_comment: 0, entry_only: 0 };
    for (const n of numbers.slice(0, 150)) counts[profileFor(n)]++;
    expect(counts).toEqual({ confirmed: 90, no_comment: 30, hidden_comment: 15, entry_only: 15 });
  });

  it("los perfiles sin comentario válido no traen texto útil", () => {
    for (const n of numbers) {
      if (profileFor(n) === "no_comment") expect((commentFor(n, "no_comment") ?? "").trim()).toBe("");
      if (profileFor(n) === "confirmed") expect(commentFor(n, "confirmed")?.trim()).toBeTruthy();
    }
  });

  it("la fecha de la calificación cae dentro de la ventana", () => {
    for (const now of [new Date("2026-12-01T00:00:00Z"), new Date("2026-12-23T15:00:00Z"), new Date("2027-01-05T00:00:00Z")]) {
      const at = instantInWindow(now);
      expect(at.getTime()).toBeGreaterThanOrEqual(RAFFLE_STARTS_AT.getTime());
      expect(at.getTime()).toBeLessThan(RAFFLE_CLOSES_AT.getTime());
    }
    expect(instantInWindow(new Date("2026-12-23T15:00:00Z")).toISOString()).toBe("2026-12-23T15:00:00.000Z");
  });

  it("valida la cantidad pedida", () => {
    expect(parseCount(undefined)).toBe(150);
    expect(parseCount("500")).toBe(500);
    for (const bad of ["0", "501", "-3", "abc", "1.5", ""]) expect(parseCount(bad)).toBeNull();
  });
});

describe("checkDbHost", () => {
  const host = "ep-dev-1.neon.tech";
  const url = `postgresql://user:secret@${host}/db`;

  it("acepta coincidencia sin importar mayúsculas", () => {
    expect(checkDbHost(url, host.toUpperCase())).toEqual({ ok: true });
  });
  it("rechaza host faltante, vacío, URL inválida y host distinto", () => {
    expect(checkDbHost(url, undefined)).toMatchObject({ ok: false, reason: "missing_expected" });
    expect(checkDbHost(url, "  ")).toMatchObject({ ok: false, reason: "missing_expected" });
    expect(checkDbHost(undefined, host)).toMatchObject({ ok: false, reason: "missing_url" });
    expect(checkDbHost("no es url", host)).toMatchObject({ ok: false, reason: "invalid_url" });
    expect(checkDbHost(url, "ep-prod.neon.tech")).toMatchObject({ ok: false, reason: "mismatch" });
    expect(checkDbHost(`postgresql://u:p@x${host}/db`, host)).toMatchObject({ ok: false, reason: "mismatch" });
  });
});
