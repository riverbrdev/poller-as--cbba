import { describe, expect, it } from "vitest";
import { getRaffleProgressState } from "@/components/raffle/progress-state";

describe("getRaffleProgressState", () => {
  it("0 % antes de inscribirse", () => {
    expect(getRaffleProgressState(false, false, false)).toEqual({ percent: 0, doneSteps: 0, missingSteps: 3 });
  });
  it("33 % con los datos enviados", () => {
    expect(getRaffleProgressState(true, false, false)).toEqual({ percent: 33, doneSteps: 1, missingSteps: 2 });
  });
  it("67 % con datos y calificación, o datos y comentario", () => {
    expect(getRaffleProgressState(true, true, false).percent).toBe(67);
    expect(getRaffleProgressState(true, false, true).percent).toBe(67);
  });
  it("100 % con los tres pasos", () => {
    expect(getRaffleProgressState(true, true, true)).toEqual({ percent: 100, doneSteps: 3, missingSteps: 0 });
  });
  it("sin inscripción no cuentan los otros pasos", () => {
    expect(getRaffleProgressState(false, true, true).percent).toBe(0);
  });
});
