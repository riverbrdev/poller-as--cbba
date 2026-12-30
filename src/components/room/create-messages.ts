// Textos visibles de "Mis salas" y de la creación de una sala.
import { ROOM_MAX_OPTIONS, ROOM_MAX_OPEN_PER_CREATOR, ROOM_MIN_OPTIONS } from "@/domain/room/room";
import type { CreateRoomActionResult } from "./types";

type CreateError = Exclude<Extract<CreateRoomActionResult, { ok: false }>["error"], "too_many_rooms"> | "network";

export const CREATE_TEXT = {
  roomsTitle: "Salas",
  roomsLead: "Elige lugares, manda el link al grupo y voten dónde comer.",
  create: "Crear sala",
  creating: "Creando sala...",
  signInLead: "Para crear una sala necesitas una cuenta. Tus amigos votan sin registrarse.",
  signIn: "Ingresar para crear una sala",
  emptyTitle: "Todavía no tienes salas",
  emptyLead: "Crea una y manda el link por WhatsApp.",
  openRooms: "Abiertas",
  closedRooms: "Cerradas",
  open: "Abierta",
  closed: "Cerrada",
  createdAt: (when: string) => `Creada el ${when}`,
  people: (count: number) => (count === 0 ? "Sin votos todavía" : count === 1 ? "1 persona votó" : `${count} personas votaron`),

  newTitle: "Nueva sala",
  newLead: `Elige de ${ROOM_MIN_OPTIONS} a ${ROOM_MAX_OPTIONS} lugares para votar.`,
  back: "Mis salas",
  searchLabel: "Buscar por nombre o zona",
  all: "Todos",
  favorites: (count: number) => `Favoritos (${count})`,
  random: "Al azar",
  randomThreeLabel: "Elegir 3 al azar",
  randomOneLabel: "Sumar 1 al azar",
  noFavorites: "Todavía no tienes favoritos. Elige de la lista completa en Todos.",
  noResults: "Nada con ese nombre. Prueba con otra palabra o con la zona.",
  noRestaurants: "No hay lugares para elegir ahora. Vuelve a intentar más tarde.",
  count: (count: number) => `${count} de ${ROOM_MAX_OPTIONS} elegidos`,
  limit: `Ya elegiste ${ROOM_MAX_OPTIONS}. Quita uno para cambiar.`,
  remove: (name: string) => `Quitar ${name}`,
  tooManyTitle: `Ya tienes ${ROOM_MAX_OPEN_PER_CREATOR} salas abiertas`,
  tooManyLead: "Cierra una para crear esta. Tu elección se queda como está.",
  closeRoom: "Cerrar",
  closeRoomLabel: (names: string) => `Cerrar la sala de ${names}`,
  roomClosed: "Sala cerrada. Ya puedes crear la nueva.",
} as const;

const CREATE_ERRORS: Record<CreateError, string> = {
  invalid_options: `Elige de ${ROOM_MIN_OPTIONS} a ${ROOM_MAX_OPTIONS} lugares.`,
  restaurant_unavailable: "Uno de los lugares ya no está disponible. Recarga la página y elige otro.",
  username_required: "Primero elige tu nombre de usuario en Mi perfil.",
  invalid_input: "No se pudo leer tu elección. Recarga la página y elige otra vez.",
  rate_limited: "Creaste muchas salas seguidas. Espera una hora para crear otra.",
  network: "No se pudo crear la sala. Revisa tu conexión y vuelve a intentar.",
};

export const createErrorMessage = (error: CreateError) => CREATE_ERRORS[error];
