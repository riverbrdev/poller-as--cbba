import { z } from "zod";

/** Lo que pega el admin: coordenadas o un enlace. El mismo tope que lee el dominio. */
export const previewLocationSchema = z.object({ text: z.string().trim().min(1).max(2000) });

/** El área de Cochabamba la comprueba el caso de uso. */
export const saveLocationSchema = z.object({
  restaurantId: z.uuid(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
