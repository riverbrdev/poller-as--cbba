/** Puerto del límite de sugerencias por persona (SPEC §4, regla 7). Lo implementa infrastructure/. */
export interface SuggestionQuota {
  /** Gasta un envío. `false` si la persona ya llegó al límite. */
  consume(userId: string): Promise<boolean>;
}
