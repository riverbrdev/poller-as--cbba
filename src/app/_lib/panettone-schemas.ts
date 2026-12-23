// Validación en el borde (AGENTS.md regla 4): los slugs válidos salen de domain/.
import { z } from "zod";
import { PANETTONE_SLUGS } from "@/domain/panettone/choices";

export const panettoneVoteSchema = z.object({
  choice: z.enum(PANETTONE_SLUGS),
});
