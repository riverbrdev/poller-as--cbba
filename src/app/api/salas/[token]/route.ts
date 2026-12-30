import { connection } from "next/server";
import { useCases } from "@/composition/container";
import { isRoomToken } from "@/domain/room/room";

const HEADERS = { "Cache-Control": "private, no-store" };

const notFound = () => Response.json({ error: "not_found" }, { status: 404, headers: HEADERS });

/**
 * Estado de la sala para actualizar la pantalla. No mira sesión ni cookies, no escribe y no manda
 * Set-Cookie (FR-007); lo propio de quien mira sale de la página y de las actions.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  // Un link mal formado no llega a consultar la base.
  if (!isRoomToken(token)) return notFound();
  const view = await useCases.getRoom(token, { userId: null, guestSecret: null });
  return view ? Response.json(view.snapshot, { headers: HEADERS }) : notFound();
}
