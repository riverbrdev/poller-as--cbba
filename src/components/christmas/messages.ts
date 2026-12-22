// Textos visibles del Especial Navidad (banner de la portada y página /especial-navidad).

export const CHRISTMAS_BANNER_TEXT = {
  eyebrow: "Especial Navidad",
  title: "¿Cuál es el panetón favorito de Cochabamba?",
  lead: "Elegimos cuatro clásicos de la mesa navideña. Muy pronto vas a poder votar por el tuyo.",
  action: "Ver los panetones",
} as const;

export const CHRISTMAS_PAGE_TEXT = {
  eyebrow: "Especial Navidad 2026",
  titleStart: "La batalla del",
  titleHighlight: "panetón",
  lead: "Cuatro panetones que no faltan en la mesa boliviana. Míralos, elige tu favorito y prepárate: la votación abre muy pronto.",
  status: "Votación muy pronto",
  contendersEyebrow: "Los contendientes",
  contendersTitle: "Cuatro panetones, un solo favorito",
  contendersLead: "Así llegan a la votación. Por ahora solo puedes mirarlos.",
  voteSoon: "Votar · muy pronto",
  voteSoonLabel: (name: string) => `Votar por ${name}: la votación abre muy pronto`,
  photoAlt: (name: string) => `Empaque del panetón ${name}`,
  closingTitle: "La votación viene en camino",
  closingLead: "Estamos preparando todo para que elijas tu panetón favorito. Mientras tanto, sigue calificando tus pollerías.",
  closingAction: "Ver el ranking de pollos",
} as const;
