// Enlace de la cuenta de TikTok donde se anuncian los ganadores.
export const RAFFLE_TIKTOK_URL = "https://www.tiktok.com/@comideli.bolivia";

// Mensajes genéricos por código de error. El servidor devuelve el código y la pantalla muestra el texto.
export const RAFFLE_ERROR_TEXT = {
  invalidName: "Escribe tu nombre completo, con nombre y apellido.",
  invalidPhone: "Revisa tu número: tiene 8 dígitos y empieza con 6 o 7.",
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
    phoneHint: "8 dígitos, empieza con 6 o 7",
    submit: "Participar en el sorteo",
    submitPending: "Enviando…",
    privacy: "Usamos tus datos solo para este sorteo. Solo los administradores de ComiDeli pueden verlos.",
    registeredTitle: "Recibimos tu inscripción",
    registeredBody: "Aún no cuenta: falta confirmar tu participación con los dos pasos de la lista.",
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
  notice: {
    regionLabel: "Estado del sorteo",
    pendingPrefix: "Sorteo: te falta",
    rate: "calificar una pollería",
    comment: "dejar tu comentario",
    both: "calificar una pollería y dejar tu comentario",
    success: "¡Listo! Tu participación ya cuenta",
    back: "Volver al sorteo",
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
      "Para que tu participación cuente, desde el 23 de diciembre de 2026 debes calificar al menos una pollería y dejar un comentario en tu calificación.",
      "Puedes inscribirte hasta el 30 de diciembre de 2026 a las 23:59 (hora de Bolivia).",
      "Se sortean 100 pollos: cada ganador recibe un pollo. El sorteo es al azar entre las participaciones que cumplen el requisito.",
      "Los ganadores se anuncian en nuestro TikTok @comideli.bolivia.",
      "Tienes 48 horas desde el sorteo para reclamar tu premio; pasado ese plazo se pierde.",
      "Usamos tus datos solo para este sorteo.",
    ],
  },
  errors: RAFFLE_ERROR_TEXT,
} as const;
