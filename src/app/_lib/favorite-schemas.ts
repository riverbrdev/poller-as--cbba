// Validación en el borde (CLAUDE.md, regla 4) de favoritos.
import { z } from "zod";
import { FOOD_CATEGORIES } from "@/domain/restaurant/category";

export const favoriteSchema = z.object({
  restaurantId: z.uuid(),
  favorite: z.boolean(),
  /** Solo sirven para volver a la ficha después de ingresar. */
  slug: z.string().regex(/^[a-z0-9-]+$/),
  category: z.enum(FOOD_CATEGORIES),
});

export const visibilitySchema = z.object({ isPublic: z.boolean() });
