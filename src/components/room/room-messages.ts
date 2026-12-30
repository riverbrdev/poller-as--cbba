// Textos visibles de las salas "¿Dónde comemos hoy?".
import { ROOM_MAX_PARTICIPANTS } from "@/domain/room/room";
import type { VoteRoomActionResult } from "./types";

type VoteError = Extract<VoteRoomActionResult, { ok: false }>["error"] | "network" | "nothing_selected";

export const ROOM_TEXT = {
  title: "¿Dónde comemos hoy?",
  shareTitle: "¿Dónde comemos hoy? Vota aquí",
  lead: "Marca todos los lugares que te sirven.",
  nicknameLabel: "Tu apodo",
  nicknameHint: "Así te ven los demás. De 2 a 20 letras.",
  votingAs: (nickname: string) => `Votas como ${nickname}`,
  creatorHint: "Tú también votas, con tu usuario.",
  send: "Enviar voto",
  change: "Cambiar voto",
  sending: "Enviando...",
  saved: "Voto guardado. Puedes cambiarlo mientras la sala siga abierta.",
  votes: (count: number) => (count === 1 ? "1 voto" : `${count} votos`),
  people: (count: number) =>
    count === 0 ? "Todavía no votó nadie" : count === 1 ? "Votó 1 persona" : `Votaron ${count} personas`,
  closesAt: (when: string) => `Cierra el ${when}`,
  closed: "Sala cerrada",
  unavailable: "Ya no está disponible",
  map: "Ver en el mapa",
  rate: "Calificar",
  share: "Compartir link",
  copied: "Link copiado. Pégalo en el grupo.",
  copyFailed: "No se pudo copiar. Copia la dirección de arriba y mándala al grupo.",
  full: `La sala ya tiene ${ROOM_MAX_PARTICIPANTS} personas. Puedes ver cómo van, pero no votar.`,
  close: "Cerrar sala",
  closing: "Cerrando...",
  closeQuestion: "¿Cerrar la sala?",
  closeWarning: "Nadie más podrá votar y se verá el ganador. No se puede deshacer.",
  keepOpen: "Dejar abierta",
  closeFailed: "No se pudo cerrar la sala. Revisa tu conexión y vuelve a intentarlo.",
  winner: "Ganó",
  tie: "Empate",
  noWinner: "No hubo ganador",
  noWinnerLead: "La sala se cerró sin votos que contar.",
  results: "Cómo quedó",
  newRoom: "Crear otra sala",
  myRooms: "Mis salas",
  gone: "Esta sala ya no existe. Pide el link otra vez o crea una nueva.",
  offline: "Sin conexión: los votos pueden estar desactualizados.",
  notFoundTitle: "Esta sala no existe",
  notFoundLead: "El link está incompleto o la sala ya se borró. Pide el link otra vez.",
  fromRoulette: "¿Van en grupo?",
  fromRouletteAction: "Armen una sala y voten",
} as const;

const VOTE_ERRORS: Record<VoteError, string> = {
  nothing_selected: "Marca al menos un lugar.",
  not_found: ROOM_TEXT.gone,
  closed: "La sala se cerró y tu voto no entró. Abajo ves cómo quedó.",
  full: ROOM_TEXT.full,
  nickname_required: "Escribe tu apodo para votar.",
  nickname_invalid: "Usa un apodo de 2 a 20 letras o números, sin @ ni comas.",
  nickname_taken: "Ese apodo ya está en la sala. Escribe otro.",
  option_unavailable: "Uno de los lugares ya no está disponible. Revisa tu elección y envía otra vez.",
  invalid_input: "No se pudo leer tu voto. Recarga la página y vuelve a marcar.",
  rate_limited: "Van muchos votos seguidos. Espera unos minutos y vuelve a intentar.",
  network: "No se pudo enviar. Revisa tu conexión y toca el botón otra vez.",
};

export const voteErrorMessage = (error: VoteError) => VOTE_ERRORS[error];
export const isNicknameError = (error: VoteError) => error.startsWith("nickname_");

const WHEN = new Intl.DateTimeFormat("es-BO", {
  weekday: "long",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/La_Paz",
});

/** "jueves a las 20:30", en hora de Bolivia. Se arma por partes: igual en servidor y navegador. */
export function formatRoomTime(iso: string): string {
  const parts = WHEN.formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("weekday")} a las ${part("hour")}:${part("minute")}`;
}
