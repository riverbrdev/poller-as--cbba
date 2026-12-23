// Textos visibles del Especial Navidad (banner de la portada y página /especial-navidad).

export const CHRISTMAS_BANNER_TEXT = {
  eyebrow: "Especial Navidad",
  title: "¿Cuál es el panetón favorito de Cochabamba?",
  lead: "Cinco panetones con chispas de chocolate. Vota por tu favorito: gana el que más votos tenga.",
  action: "Ver los panetones y votar",
  voteCount: (total: number) => `${total} ${total === 1 ? "voto" : "votos"}`,
  leading: (name: string) => `Va ganando ${name}`,
} as const;

export const CHRISTMAS_PAGE_TEXT = {
  eyebrow: "Especial Navidad 2026",
  titleStart: "La batalla del",
  titleHighlight: "panetón",
  lead: "Cinco panetones con chispas de chocolate en la mesa de Cochabamba. Elige uno: gana el que más votos reciba.",
  status: "Votación abierta",
  rule: "Un voto por persona · definitivo",
  voteCount: (total: number) => `${total} ${total === 1 ? "voto" : "votos"}`,
  leading: (name: string) => `Va ganando ${name}`,
  tied: "Empate en la cima",
  contendersEyebrow: "Los contendientes",
  contendersTitle: "Puro chocolate, un solo favorito",
  contendersLead: "Un voto por cuenta y sin cambios después. Mira cómo van las votaciones.",
  vote: "Dar mi voto",
  voteLabel: (name: string) => `Votar por ${name}`,
  yourVote: "Tu voto",
  yourVoteLabel: (name: string) => `Ya votaste por ${name}`,
  alreadyVoted: "Ya votaste",
  alreadyVotedLabel: (name: string) => `Ya diste tu voto por ${name}; solo se permite uno`,
  loginToVote: "Inicia sesión para votar",
  usernameToVote: "Elige tu @usuario",
  votesLabel: (count: number) => `${count} ${count === 1 ? "voto" : "votos"}`,
  percentLabel: (percent: number) => `${percent}% de los votos`,
  photoAlt: (name: string) => `Empaque del panetón ${name}`,
  leaderBadge: "Va ganando",
  votedNotice: (name: string) => `Votaste por ${name}. Tu voto es definitivo.`,
  savedNotice: (name: string) => `¡Gracias! Tu voto por ${name} quedó registrado.`,
  loginNotice: "Inicia sesión para elegir tu panetón favorito.",
  usernameNotice: "Elige tu nombre de usuario para poder votar.",
  closingTitle: "Tu voto decide el favorito",
  closingLead: "El panetón con más votos gana el Especial Navidad. Mientras tanto, sigue calificando tus pollerías.",
  closingAction: "Ver el ranking de pollos",
  errors: {
    invalid_choice: "Elige uno de los cinco panetones.",
    user_not_found: "No encontramos tu cuenta. Vuelve a ingresar.",
    username_required: "Elige tu nombre de usuario antes de votar.",
    already_voted: "Ya diste tu voto y no se puede cambiar.",
    rate_limited: "Enviaste muchos votos seguidos. Espera un rato y vuelve a intentar.",
    season_ended: "La votación del Especial Navidad ya cerró.",
    unexpected: "No pudimos registrar tu voto. Inténtalo de nuevo.",
  } satisfies Record<string, string>,
  defaultError: "No pudimos registrar tu voto. Inténtalo de nuevo.",
} as const;

export const SNOW_TOGGLE_TEXT = {
  pause: "Pausar animaciones",
  resume: "Reanudar animaciones",
} as const;
