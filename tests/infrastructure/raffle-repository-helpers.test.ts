import { describe, expect, it } from "vitest";
import {
  decideDrawConflict,
  decideEntryConflict,
  DRAW_CONFLICTS,
  ENTRY_CONFLICTS,
  escapeLikePattern,
  sanitizedRaffleError,
  uniqueConflictFromError,
} from "@/infrastructure/db/raffle-repository";

const PHONE = "71234567";

// Simula el error de Neon/Drizzle: el mensaje trae el celular, el dato útil está en code/constraint.
function leakyUniqueError(constraint: string) {
  const pg = { code: "23505", constraint, message: `duplicate key: Key (phone)=(${PHONE}) already exists.` };
  return new Error(`Failed query: insert ... params: ${PHONE}`, { cause: pg });
}

describe("escapeLikePattern", () => {
  it("escapa % _ y \\", () => {
    expect(escapeLikePattern("100%_ok\\")).toBe("100\\%\\_ok\\\\");
  });
  it("deja intacto el texto normal", () => {
    expect(escapeLikePattern("Juan Pérez 7123")).toBe("Juan Pérez 7123");
  });
});

describe("uniqueConflictFromError", () => {
  it.each([
    ["raffle_entries_user_unique", "user"],
    ["raffle_entries_phone_unique", "phone"],
  ])("entradas: %s => %s", (constraint, conflict) => {
    expect(uniqueConflictFromError(leakyUniqueError(constraint), ENTRY_CONFLICTS)).toBe(conflict);
  });

  it.each([
    ["raffle_draws_single_initial_unique", "initial_exists"],
    ["raffle_winners_entry_unique", "entry_already_won"],
    ["raffle_winners_replaces_unique", "replacement_taken"],
  ])("sorteo: %s => %s", (constraint, conflict) => {
    expect(uniqueConflictFromError(leakyUniqueError(constraint), DRAW_CONFLICTS)).toBe(conflict);
  });

  it("devuelve null para otra constraint, otro código o un error ajeno", () => {
    expect(uniqueConflictFromError(leakyUniqueError("otra_unique"), ENTRY_CONFLICTS)).toBeNull();
    expect(uniqueConflictFromError({ code: "23514", constraint: "raffle_entries_user_unique" }, ENTRY_CONFLICTS)).toBeNull();
    expect(uniqueConflictFromError({ code: "23505", constraint: "toString" }, ENTRY_CONFLICTS)).toBeNull();
    expect(uniqueConflictFromError(new Error("x"), ENTRY_CONFLICTS)).toBeNull();
    expect(uniqueConflictFromError(null, ENTRY_CONFLICTS)).toBeNull();
  });
});

describe("sanitizedRaffleError", () => {
  it("no contiene el celular ni conserva la causa original", () => {
    const error = sanitizedRaffleError("createEntry", leakyUniqueError("otra_unique"));
    expect(error.message).not.toContain(PHONE);
    expect(error.message).toContain("23505");
    expect(error.cause).toBeUndefined();
  });
  it("funciona con errores sin código", () => {
    expect(sanitizedRaffleError("createDraw", new Error(`boom ${PHONE}`)).message).not.toContain(PHONE);
  });
});

describe("decideEntryConflict", () => {
  it("prioriza la cuenta sobre el celular", () => {
    expect(decideEntryConflict({ userHasEntry: true, phoneTaken: true })).toBe("user");
    expect(decideEntryConflict({ userHasEntry: true, phoneTaken: false })).toBe("user");
  });
  it("reporta el celular si solo él choca", () => {
    expect(decideEntryConflict({ userHasEntry: false, phoneTaken: true })).toBe("phone");
  });
  it("devuelve null si ninguna relectura explica el error", () => {
    expect(decideEntryConflict({ userHasEntry: false, phoneTaken: false })).toBeNull();
  });
});

describe("decideDrawConflict", () => {
  it("sigue la prioridad initial_exists, entry_already_won, replacement_taken", () => {
    expect(decideDrawConflict({ initialExists: true, anyEntryAlreadyWon: true, replacementTaken: true })).toBe("initial_exists");
    expect(decideDrawConflict({ initialExists: false, anyEntryAlreadyWon: true, replacementTaken: true })).toBe("entry_already_won");
    expect(decideDrawConflict({ initialExists: false, anyEntryAlreadyWon: false, replacementTaken: true })).toBe("replacement_taken");
  });
  it("devuelve null si no hay causa", () => {
    expect(decideDrawConflict({ initialExists: false, anyEntryAlreadyWon: false, replacementTaken: false })).toBeNull();
  });
});
