export type RaffleNextStep = "rate" | "comment" | null;

export type RaffleRequirementsState = {
  /** Cumplió los dos pasos: la participación cuenta. */
  confirmed: boolean;
  /** Cuántos pasos faltan (0, 1 o 2). */
  missingCount: 0 | 1 | 2;
  /** El paso que toca hacer ahora: primero calificar, luego comentar. */
  nextStep: RaffleNextStep;
};

/** Resume el progreso que calculó el servidor. No decide nada nuevo: solo lo ordena para la pantalla. */
export function getRequirementsState(hasRating: boolean, hasComment: boolean): RaffleRequirementsState {
  const missingCount = (Number(!hasRating) + Number(!hasComment)) as 0 | 1 | 2;
  const nextStep: RaffleNextStep = !hasRating ? "rate" : !hasComment ? "comment" : null;
  return { confirmed: missingCount === 0, missingCount, nextStep };
}

export type RaffleStepId = "data" | "rating" | "comment";
export type RaffleStepStatus = "done" | "current" | "pending";

/**
 * Estado visual de cada uno de los 3 pasos, en orden (datos, calificar, comentar).
 * Solo uno está "en curso": el primero que falta. Solo ordena lo que ya calculó el servidor.
 */
export function getStepStatuses(joined: boolean, hasRating: boolean, hasComment: boolean): Record<RaffleStepId, RaffleStepStatus> {
  const done = [joined, joined && hasRating, joined && hasRating && hasComment];
  const currentIndex = done.indexOf(false);
  const statusAt = (index: number): RaffleStepStatus =>
    done[index] ? "done" : index === currentIndex ? "current" : "pending";
  return { data: statusAt(0), rating: statusAt(1), comment: statusAt(2) };
}
