import type { PanettoneSlug } from "@/domain/panettone/choices";
import type { PanettoneCounts } from "@/domain/panettone/votes";

/** Puerto de los upvotes del Especial Navidad. Lo implementa infrastructure/db. */
export interface PanettoneVoteRepository {
  counts(): Promise<PanettoneCounts>;
  /** El panetón elegido por esta persona, o null si todavía no votó. */
  choiceFor(userId: string): Promise<PanettoneSlug | null>;
  /**
   * Inserta el voto si la persona no tiene uno (clave primaria user_id).
   * Devuelve false si ya votó: no se puede cambiar ni repetir.
   */
  voteIfAbsent(userId: string, slug: PanettoneSlug): Promise<boolean>;
}
