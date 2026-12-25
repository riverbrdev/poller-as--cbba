/**
 * Si el próximo voto debe devolver solo a la persona al sorteo: está inscrita y le falta algún paso.
 * Se evalúa con el progreso ANTERIOR al voto, para que el voto que completa la participación también regrese.
 * `progress` es null cuando no aplica (sorteo cerrado, sin sesión o sin inscripción).
 */
export function shouldReturnToRaffle(progress: { hasRating: boolean; hasComment: boolean } | null): boolean {
  return progress !== null && !(progress.hasRating && progress.hasComment);
}
