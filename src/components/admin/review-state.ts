import type { FieldErrors } from "@/components/suggestion/form-state";

export type ReviewOutcome = "approved" | "rejected" | "already_reviewed";

/** Resultado de revisar una sugerencia. Con `settled` la tarjeta sale de la lista; con `error` sigue abierta. */
export type ReviewState =
  | { status: "idle" }
  | { status: "settled"; outcome: ReviewOutcome }
  | { status: "error"; fieldErrors: FieldErrors; error: string | null };

export type ReviewAction = (formData: FormData) => Promise<ReviewState>;
