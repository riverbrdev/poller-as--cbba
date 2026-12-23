import { describe, expect, it } from "vitest";
import { RAFFLE_TEXT } from "@/components/raffle/messages";
import { checkFullName, checkPhone, isLiveIssue } from "@/components/raffle/field-validation";
import { normalizeBolivianMobile } from "@/domain/raffle/phone";
import { normalizeFullName } from "@/domain/raffle/full-name";

const PHONES = [
  "", "7", "5", "6", "71234567", "61234567", "712345678", "7123456789", "81234567", "512345678",
  "7123 4567", "712-34567", "+59171234567", "59171234567", "0059171234567", "+591 7123 4567",
  "+5917123456", "(712) 34567", "7123a567", "abc", "+59", "5917", "+59181234567", "591", "71234567 ",
];
const NAMES = [
  "", "Ana", "Ana Li", "A B", "Juan Pérez", "María José Ñuñez", "O'Brien Smith", "Ana-María Pérez",
  "Juan 2", "Juan Pérez!", "  Juan   Pérez  ", "Juan P", "x".repeat(81), `${"a".repeat(40)} ${"b".repeat(40)}`,
  "Jo Li", "J. Pérez",
];

describe("checkPhone", () => {
  it.each(PHONES)("coincide con normalizeBolivianMobile para %j", (input) => {
    expect(checkPhone(input).valid).toBe(normalizeBolivianMobile(input) !== null);
  });

  it("marca un número demasiado largo apenas se escriben", () => {
    expect(checkPhone("712345678").issue).toBe("tooMany");
    expect(isLiveIssue("tooMany")).toBe(true);
  });

  it("marca un inicio distinto de 6 o 7", () => {
    expect(checkPhone("8").issue).toBe("badStart");
    expect(checkPhone("52").issue).toBe("badStart");
    // "5" puede ser el inicio de 591: se espera al siguiente dígito.
    expect(checkPhone("5").issue).toBe("tooFew");
  });

  it("marca letras y símbolos, pero acepta espacios, guiones y prefijo", () => {
    expect(checkPhone("71a").issue).toBe("invalidChars");
    expect(checkPhone("+591 7123-4567").issue).toBeNull();
  });

  it("no reprocha el prefijo mientras se escribe", () => {
    expect(checkPhone("+59").issue).toBe("tooFew");
    expect(isLiveIssue(checkPhone("+59").issue)).toBe(false);
  });

  it("que falten números solo cuenta como problema al salir del campo", () => {
    expect(checkPhone("712").issue).toBe("tooFew");
    expect(isLiveIssue("tooFew")).toBe(false);
  });

  it("cuenta los dígitos sin el prefijo", () => {
    expect(checkPhone("+591 7123").digits).toBe(4);
  });
});

describe("checkFullName", () => {
  it.each(NAMES)("coincide con normalizeFullName para %j", (input) => {
    expect(checkFullName(input).valid).toBe(normalizeFullName(input) !== null);
  });

  it("marca números y símbolos al instante", () => {
    expect(checkFullName("Juan 2").issue).toBe("invalidChars");
  });

  it("falta apellido se informa pero solo tras el blur", () => {
    expect(checkFullName("Juan").issue).toBe("missingSurname");
    expect(isLiveIssue("missingSurname")).toBe(false);
  });

  it("marca un nombre demasiado largo", () => {
    expect(checkFullName("a".repeat(81)).issue).toBe("tooLong");
  });
});

describe("mensajes", () => {
  it("hay un mensaje para cada problema, sin jerga de dígitos", () => {
    const all = [...Object.values(RAFFLE_TEXT.form.phoneErrors), ...Object.values(RAFFLE_TEXT.form.nameErrors)];
    expect(all.every((text) => text.length > 0 && !/sobran|dígitos/i.test(text))).toBe(true);
    expect(Object.keys(RAFFLE_TEXT.form.phoneErrors).sort()).toEqual(["badStart", "invalidChars", "tooFew", "tooMany"]);
    expect(Object.keys(RAFFLE_TEXT.form.nameErrors).sort()).toEqual(["invalidChars", "missingSurname", "tooLong", "tooShort"]);
  });
});
