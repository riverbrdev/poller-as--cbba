import { describe, expect, it } from "vitest";
import { raffleFormSchema, RAFFLE_FIELD_MAX_LENGTH } from "@/app/_lib/raffle-schemas";
import { raffleResultToFormState } from "@/app/_lib/raffle-result";
import { RAFFLE_ERROR_TEXT } from "@/components/raffle/messages";
import type { JoinRaffleError } from "@/application/raffle/join-raffle";

describe("raffleFormSchema", () => {
  it("acepta nombre y celular como texto", () => {
    expect(raffleFormSchema.safeParse({ fullName: "Ana Pérez", phone: "71234567" }).success).toBe(true);
  });
  it("rechaza campos ausentes o que no son texto", () => {
    expect(raffleFormSchema.safeParse({ fullName: "Ana Pérez", phone: null }).success).toBe(false);
    expect(raffleFormSchema.safeParse({ phone: "71234567" }).success).toBe(false);
  });
  it("rechaza textos demasiado largos", () => {
    const long = "a".repeat(RAFFLE_FIELD_MAX_LENGTH + 1);
    expect(raffleFormSchema.safeParse({ fullName: long, phone: "71234567" }).success).toBe(false);
    expect(raffleFormSchema.safeParse({ fullName: "Ana Pérez", phone: long }).success).toBe(false);
  });
});

describe("raffleResultToFormState", () => {
  it("éxito => joined", () => {
    expect(raffleResultToFormState({ ok: true })).toEqual({ joined: true });
  });
  it("errores de campo", () => {
    expect(raffleResultToFormState({ ok: false, error: "invalid_name" }).fieldErrors?.fullName).toBe(RAFFLE_ERROR_TEXT.invalidName);
    expect(raffleResultToFormState({ ok: false, error: "invalid_phone" }).fieldErrors?.phone).toBe(RAFFLE_ERROR_TEXT.invalidPhone);
    expect(raffleResultToFormState({ ok: false, error: "phone_taken" }).fieldErrors?.phone).toBe(RAFFLE_ERROR_TEXT.phoneTaken);
  });
  it("errores generales", () => {
    expect(raffleResultToFormState({ ok: false, error: "closed" }).error).toBe(RAFFLE_ERROR_TEXT.closed);
    expect(raffleResultToFormState({ ok: false, error: "already_participated" }).error).toBe(RAFFLE_ERROR_TEXT.alreadyJoined);
    expect(raffleResultToFormState({ ok: false, error: "user_not_found" }).error).toBe(RAFFLE_ERROR_TEXT.generic);
  });
  it("ningún resultado incluye texto fuera de RAFFLE_ERROR_TEXT (ni celular ni nombre)", () => {
    const allowed = new Set<string>(Object.values(RAFFLE_ERROR_TEXT));
    const errors: JoinRaffleError[] = ["closed", "user_not_found", "username_required", "invalid_name", "invalid_phone", "already_participated", "phone_taken"];
    for (const error of errors) {
      const state = raffleResultToFormState({ ok: false, error });
      const texts = [state.error, state.fieldErrors?.fullName, state.fieldErrors?.phone].filter((t): t is string => t !== undefined);
      expect(texts.length).toBeGreaterThan(0);
      for (const text of texts) expect(allowed.has(text)).toBe(true);
    }
  });
});
