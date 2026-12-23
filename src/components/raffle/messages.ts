// Enlace de la cuenta de TikTok donde se anuncian los ganadores.
export const RAFFLE_TIKTOK_URL = "https://www.tiktok.com/@comideli.bolivia";

// Mensajes genéricos por código de error. El servidor devuelve el código y la pantalla muestra el texto.
export const RAFFLE_ERROR_TEXT = {
  invalidName: "Escribe tu nombre y apellido, por ejemplo Ana Pérez.",
  invalidPhone: "Revisa tu celular: tiene 8 números y empieza con 6 o 7, por ejemplo 71234567.",
  closed: "El sorteo ya cerró. Gracias por tu interés.",
  alreadyJoined: "Ya estás participando en este sorteo.",
  phoneTaken: "Este número ya está registrado en el sorteo.",
  rateLimited: "Hiciste demasiados intentos. Espera unos minutos y vuelve a intentar.",
  generic: "No pudimos registrar tu participación. Intenta de nuevo.",
} as const;

export type RaffleErrorCode = keyof typeof RAFFLE_ERROR_TEXT;

export const RAFFLE_TEXT = {
  status: {
    pendingTitle: "Casi listo: falta confirmar tu participación",
    confirmedTitle: "¡Participación confirmada!",
    pendingBadge: "Pendiente",
    confirmedBadge: "Confirmada",
    missingOne: "Te falta 1 paso. Tu inscripción solo cuenta cuando cumples los dos.",
    missingTwo: "Te faltan 2 pasos. Tu inscripción solo cuenta cuando cumples los dos.",
  },
  button: {
    // "Sorteo" + " de 100 pollos": en celular se ve solo el corto y el resto queda para lectores de pantalla.
    short: "Sorteo",
    longSuffix: " de 100 pollos",
  },
  prompt: {
    title: "Sorteo de 100 pollos 🍗",
  },
  form: {
    title: "Participa en el sorteo",
    fullNameLabel: "Nombre completo",
    phoneLabel: "Celular o WhatsApp",
    phoneHint: "8 números, empieza con 6 o 7",
    phonePlaceholder: "71234567",
    fullNamePlaceholder: "Ana Pérez",
    phoneErrors: {
      invalidChars: "Escribe solo números.",
      badStart: "Los celulares de Bolivia empiezan con 6 o 7.",
      tooMany: "Tu número es muy largo. Un celular de Bolivia tiene 8 números, por ejemplo 71234567.",
      tooFew: "Faltan números. Escribe los 8 de tu celular.",
    },
    phoneValid: "Número válido",
    nameErrors: {
      invalidChars: "Escribe solo letras, sin números ni símbolos.",
      tooLong: "Tu nombre es muy largo. Escribe solo tu nombre y apellido.",
      missingSurname: "Falta tu apellido. Escribe nombre y apellido, por ejemplo Ana Pérez.",
      tooShort: "Escribe tu nombre y apellido, por ejemplo Ana Pérez.",
    },
    nameValid: "Nombre válido",
    submit: "Participar en el sorteo",
    submitPending: "Enviando…",
    privacy: "Usamos tus datos solo para este sorteo. Solo los administradores de ComiDeli pueden verlos.",
    registeredTitle: "Recibimos tu inscripción",
    registeredBody: "Aún no cuenta: te faltan los dos pasos de abajo.",
    registeredCta: "Ver mis pasos",
    tiktok: "Ver resultados en TikTok",
  },
  requirements: {
    title: "Para que tu participación cuente",
    ratingStep: "Califica una pollería",
    commentStep: "Deja un comentario en tu calificación",
    done: "Listo",
    pending: "Pendiente",
    rateCta: "Calificar una pollería",
    commentCta: "Dejar mi comentario",
    rateHint: "Entra a una pollería del ranking y ponle tus estrellas.",
    commentHint: "El comentario va dentro de tu calificación, en la página de la pollería.",
    commentLead: "Ya calificaste. Abre la pollería que calificaste y escribe tu comentario en tu calificación.",
    allDone: "¡Tu participación cuenta! Solo falta esperar el sorteo.",
  },
  guide: {
    title: "3 pasos para participar",
    warning: "Sin los pasos 2 y 3 tu participación no cuenta.",
    dataStep: "Deja tus datos",
    dataHint: "Llena el formulario de abajo.",
    ratingStep: "Califica una pollería",
    ratingHint: "Entra a una pollería del ranking y ponle tus estrellas.",
    commentStep: "Deja un comentario en tu calificación",
    commentHint: "El comentario va dentro de tu calificación.",
    current: "En curso",
    afterTitle: "Ahora faltan 2 pasos",
    afterWarning: "Sin ellos tu participación no cuenta.",
    afterCta: "Ir a calificar",
  },
  notice: {
    regionLabel: "Estado del sorteo",
    pendingPrefix: "Sorteo: te falta",
    rate: "calificar una pollería",
    comment: "dejar tu comentario",
    both: "calificar una pollería y dejar tu comentario",
    success: "¡Listo! Tu participación ya cuenta",
    back: "Volver al sorteo",
  },
  progress: {
    label: "Avance en el sorteo",
    // "Vas en 33 %: te faltan 2 pasos"
    atPrefix: "Vas en",
    missingOne: "te falta 1 paso",
    missingMany: "te faltan {n} pasos",
    complete: "Completaste los 3 pasos",
  },
  afterRating: {
    done: "¡Listo!",
    countdown: "Te llevamos de vuelta al sorteo en",
    announce: "Calificación guardada. Te llevamos de vuelta al sorteo en 4 segundos. Puedes quedarte aquí.",
    arriving: "Volviendo al sorteo",
    goNow: "Ir al sorteo ahora",
    stay: "Quedarme aquí",
    stayed: "Listo, te quedas aquí. Puedes volver al sorteo cuando quieras.",
  },
  verify: {
    button: "Verificar mis pasos",
    pending: "Verificando…",
    done: "Pasos verificados",
    hint: "Si ya cumpliste un paso, verifícalo para actualizar la lista.",
  },
  rules: {
    title: "Reglas del sorteo",
    items: [
      "Participa cualquier persona con cuenta en ComiDeli.",
      "Una participación por persona: un solo cupo por cuenta y por número de celular.",
      "Deja tu nombre completo y un celular real. Si son falsos o no podemos contactarte, tu participación se anula.",
      "Solo cuentan las calificaciones y comentarios hechos desde el 23 de diciembre de 2026.",
      "Puedes inscribirte hasta el 30 de diciembre de 2026 a las 23:59 (hora de Bolivia).",
      "Se sortean 100 pollos: cada ganador recibe un pollo. El sorteo es al azar entre las participaciones que cumplen el requisito.",
      "Los ganadores se anuncian en nuestro TikTok @comideli.bolivia.",
      "Tienes 48 horas desde el sorteo para reclamar tu premio; pasado ese plazo se pierde.",
      "Usamos tus datos solo para este sorteo.",
    ],
  },
  errors: RAFFLE_ERROR_TEXT,
} as const;
