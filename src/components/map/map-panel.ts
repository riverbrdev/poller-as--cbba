/**
 * Alturas del panel inferior en celular. Las cadenas CSS y `panelHeight` describen lo mismo:
 * el CSS dibuja y los píxeles sirven para encuadrar el mapa y soltar el arrastre.
 */
/** Celular en horizontal: la lista va al costado y el panel no cambia de alto. Ver `side:` en globals.css. */
export const SIDE_QUERY = "(orientation: landscape) and (max-height: 500px) and (min-width: 560px) and (max-width: 1023.98px)";

export const PANEL_STEPS = ["low", "mid", "high"] as const;

export type PanelStep = (typeof PANEL_STEPS)[number];

/** Recogido: asa, contador, aviso y el primer local. */
const LOW = 160;
/** Lo que medio y alto dejan libre arriba: filtros, zoom y el botón "Cerca de mí". */
const ABOVE_MID = 296;
const ABOVE_HIGH = 152;
const MID_SHARE = 0.46;

export const PANEL_CSS: Record<PanelStep, string> = {
  low: `${LOW}px`,
  mid: `max(${LOW}px, min(${MID_SHARE * 100}%, 100% - ${ABOVE_MID}px))`,
  high: `max(${LOW}px, 100% - ${ABOVE_HIGH}px)`,
};

/** Alto del panel cuando muestra la ficha de un local. */
export const DETAIL_HEIGHT = 224;

export function panelHeight(step: PanelStep, stageHeight: number): number {
  if (step === "low") return LOW;
  const wanted = step === "mid" ? Math.min(stageHeight * MID_SHARE, stageHeight - ABOVE_MID) : stageHeight - ABOVE_HIGH;
  return Math.max(LOW, wanted);
}

/** El paso más parecido al alto donde se soltó el asa. */
export function nearestStep(height: number, stageHeight: number): PanelStep {
  const gap = (step: PanelStep) => Math.abs(panelHeight(step, stageHeight) - height);
  return PANEL_STEPS.reduce((best, step) => (gap(step) < gap(best) ? step : best));
}
