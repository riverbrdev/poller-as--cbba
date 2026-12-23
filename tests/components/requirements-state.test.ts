import { describe, expect, it } from "vitest";
import { getRequirementsState, getStepStatuses } from "@/components/raffle/requirements-state";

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

describe("getStepStatuses", () => {
  it("sin inscribirse: los datos están en curso y el resto pendiente", () => {
    expect(getStepStatuses(false, false, false)).toEqual({ data: "current", rating: "pending", comment: "pending" });
  });

  it("inscrita: toca calificar", () => {
    expect(getStepStatuses(true, false, false)).toEqual({ data: "done", rating: "current", comment: "pending" });
  });

  it("calificó: toca comentar", () => {
    expect(getStepStatuses(true, true, false)).toEqual({ data: "done", rating: "done", comment: "current" });
  });

  it("todo listo: ningún paso en curso", () => {
    expect(getStepStatuses(true, true, true)).toEqual({ data: "done", rating: "done", comment: "done" });
  });

  it("un comentario sin calificación no salta el paso de calificar", () => {
    expect(getStepStatuses(true, false, true)).toEqual({ data: "done", rating: "current", comment: "pending" });
  });
});
