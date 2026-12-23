import { describe, expect, it } from "vitest";
import { getRequirementsState } from "@/components/raffle/requirements-state";

describe("getRequirementsState", () => {
  it("sin pasos: faltan 2 y toca calificar", () => {
    expect(getRequirementsState(false, false)).toEqual({ confirmed: false, missingCount: 2, nextStep: "rate" });
  });

  it("solo calificó: falta 1 y toca comentar", () => {
    expect(getRequirementsState(true, false)).toEqual({ confirmed: false, missingCount: 1, nextStep: "comment" });
  });

  it("comentario sin calificación: sigue tocando calificar", () => {
    expect(getRequirementsState(false, true)).toEqual({ confirmed: false, missingCount: 1, nextStep: "rate" });
  });

  it("ambos pasos: confirmada y sin paso pendiente", () => {
    expect(getRequirementsState(true, true)).toEqual({ confirmed: true, missingCount: 0, nextStep: null });
  });
});
