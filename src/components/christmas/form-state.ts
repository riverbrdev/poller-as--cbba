import type { VotePanettoneError } from "@/application/panettone/vote-panettone";
import type { PanettoneSlug } from "@/domain/panettone/choices";

/** Estado del formulario de voto. Coincide con el de la server action (se pasa por props). */
export type PanettoneVoteFormState =
  | { status: "idle" }
  | { status: "saved"; choice: PanettoneSlug }
  | { status: "error"; error: VotePanettoneError | "rate_limited" | "season_ended" | "unexpected" };
