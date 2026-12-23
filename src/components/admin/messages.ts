/** Textos visibles del área de administración (spec 003). */
export const ADMIN_TEXT = {
  title: "Panel de administración",
  breadcrumb: "ComiDeli / Administración",
  badge: "Solo admins",
  greeting: (username: string) => `Hola, @${username}`,
  comingSoonTitle: "Las herramientas llegan pronto",
  comingSoon:
    "Las herramientas de administración llegan en las próximas entregas: analíticas de calificaciones, moderación de comentarios, sugerencias y reportes.",
  backToRanking: "Ir al ranking",
} as const;

/** Textos del panel de sorteo de pollos (admin). Nunca se muestra el correo de nadie. */
export const ADMIN_RAFFLE_TEXT = {
  title: "Sorteo de pollos",
  counters: {
    entries: "Inscritas",
    confirmed: "Confirmadas",
    confirmedHint: "Calificaron y comentaron desde el 23 de diciembre.",
  },
  search: {
    label: "Buscar por nombre, celular o @usuario",
    submit: "Buscar",
  },
  entries: {
    title: "Participantes",
    empty: "Todavía no hay participantes.",
    emptySearch: "No encontramos participantes con esa búsqueda.",
    confirmed: "Confirmada",
    pending: "Falta cumplir requisitos",
    joinedOn: (date: string) => `Se inscribió el ${date}`,
    noUsername: "Sin @usuario",
  },
  pagination: {
    label: "Paginación de participantes",
    previous: "Anterior",
    next: "Siguiente",
    page: (page: number) => `Página ${page}`,
  },
  winners: {
    title: "Ganadores",
    empty: "Todavía no hay ganadores. Se sortean al cerrar la participación.",
    status: {
      pending: "Pendiente",
      claimed: "Reclamado",
      expired: "Vencido",
    },
    kind: {
      initial: "Sorteo inicial",
      replacement: "Reemplazo",
    },
    claimDeadline: (date: string) => `Hora límite para reclamar: ${date}`,
    expiredOn: (date: string) => `Venció el ${date}`,
    claim: "Marcar como reclamado",
    claimPending: "Guardando…",
    replace: "Sortear reemplazo",
    replacePending: "Sorteando…",
    replaced: "Ya se sorteó su reemplazo.",
    reasonLabel: "Motivo del reemplazo",
    reasonHint: "Entre 5 y 200 caracteres. Queda registrado.",
    noUsername: "Sin @usuario",
  },
  draw: {
    title: "Sortear pollos",
    prizes: (count: number) => `Sortear ${count} pollos`,
    pending: "Sorteando…",
    notClosed: "El sorteo se habilita cuando cierre la participación.",
    alreadyDone: "El sorteo inicial ya se hizo.",
    fewerThanPrizes: (confirmed: number, prizes: number) =>
      confirmed === 0
        ? `Todavía no hay confirmadas: no habrá ganadores (se necesitan ${prizes} pollos).`
        : `Hay menos de ${prizes} confirmadas: ganan todas las ${confirmed}.`,
    dialogTitle: "¿Sortear ahora?",
    dialogDescription: (prizes: number, confirmed: number) =>
      `Esto elige ${prizes} ganadores al azar entre ${confirmed} confirmadas y no se puede deshacer.`,
    confirm: "Sí, sortear ahora",
    cancel: "Cancelar",
  },
  close: "Cerrar",
} as const;
