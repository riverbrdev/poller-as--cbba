import { z } from "zod";

export const friendshipMutationSchema = z.object({
  username: z.string().regex(/^[a-zA-Z0-9_]{3,20}$/),
  operation: z.enum(["send", "accept", "reject", "cancel", "remove"]),
});

export const friendshipSearchParamsSchema = z.object({
  tab: z.enum(["friends", "requests", "search"]).catch("friends"),
  q: z.string().max(21).catch(""),
  offset: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER).catch(0),
});
