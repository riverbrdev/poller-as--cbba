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
