import { describe, expect, it } from "vitest";
import { normalizeBolivianMobile } from "@/domain/raffle/phone";

describe("normalizeBolivianMobile", () => {
  it.each([
    ["71234567", "71234567"],
    ["61234567", "61234567"],
    ["+591 71234567", "71234567"],
    ["+591 7123-4567", "71234567"],
    ["591 7123 4567", "71234567"],
    ["00591 71234567", "71234567"],
    ["(+591) 7123-4567", "71234567"],
    ["  7123 4567  ", "71234567"],
    ["+59171234567", "71234567"],
  ])("acepta %s y devuelve 8 dígitos", (input, expected) => {
    expect(normalizeBolivianMobile(input)).toBe(expected);
  });

  it.each([
    "7123456", // 7 dígitos
    "712345678", // 9 dígitos
    "51234567", // empieza con 5
    "81234567", // empieza con 8
    "7123abcd", // letras
    "",
    "   ",
    "+591",
    "+1 7123 4567", // otro país
    "+591 5123 4567", // prefijo de país válido pero número que empieza con 5
    "59112345678", // con 591 y número que empieza con 1
    "+591 712345", // muy corto
    "7123.4567", // separador no permitido
  ])("rechaza %j", (input) => {
    expect(normalizeBolivianMobile(input)).toBeNull();
  });
});
