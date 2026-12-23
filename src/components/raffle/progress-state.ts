export const RAFFLE_TOTAL_STEPS = 3;

export type RaffleProgressState = {
  /** Porcentaje entero: 0, 33, 67 o 100. */
  percent: number;
  /** Pasos cumplidos (0 a 3). */
  doneSteps: number;
  /** Pasos que faltan (0 a 3). */
  missingSteps: number;
};

/**
 * Avance del sorteo en 3 pasos: datos enviados, calificó una pollería, dejó comentario. Solo presenta lo que
 * calculó el servidor (`status.participated` y `status.progress`); no decide nada.
 */
export function getRaffleProgressState(joined: boolean, hasRating: boolean, hasComment: boolean): RaffleProgressState {
  const doneSteps = Number(joined) + Number(joined && hasRating) + Number(joined && hasComment);
  return {
    percent: Math.round((doneSteps / RAFFLE_TOTAL_STEPS) * 100),
    doneSteps,
    missingSteps: RAFFLE_TOTAL_STEPS - doneSteps,
  };
}
