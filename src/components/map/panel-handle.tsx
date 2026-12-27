"use client";

import { useRef, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { nearestStep, PANEL_CSS, PANEL_STEPS, panelHeight, type PanelStep } from "./map-panel";
import { MAP_TEXT } from "./messages";

type PanelHandleProps = {
  step: PanelStep;
  /** Paso más bajo permitido: "mid" sin resultados, para que el aviso no quede tapado. */
  minStep: PanelStep;
  onStep: (step: PanelStep) => void;
  /** Contenedor que define el alto del panel con `--panel-h`. */
  stageRef: RefObject<HTMLDivElement | null>;
  count: string;
  detail: string | null;
};

/** Menos que esto es un toque, no un arrastre. */
const DRAG_THRESHOLD = 8;

/** Asa del panel: se arrastra o se toca. Con teclado, Enter cambia de altura y las flechas suben o bajan. */
export function PanelHandle({ step, minStep, onStep, stageRef, count, detail }: PanelHandleProps) {
  const drag = useRef<{ y: number; height: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const index = PANEL_STEPS.indexOf(step);
  const minIndex = PANEL_STEPS.indexOf(minStep);
  /** Ningún gesto baja el panel por debajo del paso mínimo. */
  const atLeastMin = (candidate: PanelStep) => (PANEL_STEPS.indexOf(candidate) < minIndex ? minStep : candidate);
  const next = atLeastMin(PANEL_STEPS[(index + 1) % PANEL_STEPS.length]!);

  const start = (event: PointerEvent<HTMLButtonElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    dragged.current = false;
    drag.current = { y: event.clientY, height: panelHeight(step, stage.clientHeight), moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const heightAt = (clientY: number, stage: HTMLDivElement) => {
    const { y, height } = drag.current!;
    return Math.min(panelHeight("high", stage.clientHeight), Math.max(panelHeight("low", stage.clientHeight), height + y - clientY));
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const stage = stageRef.current;
    if (!stage || !drag.current) return;
    if (!drag.current.moved && Math.abs(event.clientY - drag.current.y) < DRAG_THRESHOLD) return;
    drag.current.moved = true;
    stage.dataset.dragging = "";
    stage.style.setProperty("--panel-h", `${heightAt(event.clientY, stage)}px`);
  };

  /** Quita lo que deja el arrastre (marca y altura en píxeles) y pone la altura CSS del paso indicado. */
  const clearDrag = (stage: HTMLDivElement, css: string) => {
    drag.current = null;
    delete stage.dataset.dragging;
    // Si el paso no cambia, React no reescribe el estilo: se repone a mano.
    stage.style.setProperty("--panel-h", css);
  };

  const end = (event: PointerEvent<HTMLButtonElement>) => {
    const stage = stageRef.current;
    if (!stage || !drag.current?.moved) {
      drag.current = null;
      return;
    }
    const target = atLeastMin(nearestStep(heightAt(event.clientY, stage), stage.clientHeight));
    dragged.current = true;
    clearDrag(stage, PANEL_CSS[target]);
    onStep(target);
  };

  // Cancelar el gesto (el sistema se lo quita) vuelve al paso actual; no cambia de paso.
  const cancel = () => {
    const stage = stageRef.current;
    if (stage) clearDrag(stage, PANEL_CSS[step]);
    drag.current = null;
  };

  // Si el asa pierde la captura a mitad del arrastre, se limpia igual que al cancelar.
  const lostCapture = () => {
    if (drag.current?.moved) cancel();
    else drag.current = null;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const offset = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0;
    if (!offset) return;
    event.preventDefault();
    onStep(PANEL_STEPS[Math.min(PANEL_STEPS.length - 1, Math.max(minIndex, index + offset))]!);
  };

  const Chevron = step === "high" ? ChevronDown : ChevronUp;

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={cancel}
      onLostPointerCapture={lostCapture}
      // El arrastre termina en un "click" que no debe cambiar otra vez la altura.
      onClick={(event) => (dragged.current && event.detail > 0 ? (dragged.current = false) : onStep(next))}
      onKeyDown={onKeyDown}
      className="flex min-h-12 w-full shrink-0 cursor-grab touch-none flex-col items-center justify-center gap-1 rounded-t-2xl px-3 focus-visible:-outline-offset-2 active:cursor-grabbing lg:hidden side:hidden"
    >
      <span aria-hidden="true" className="h-1 w-10 rounded-full bg-line-strong" />
      <span className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
        <span aria-live="polite">{count}</span>
        {detail ? <span className="font-bold text-ink-muted">{detail}</span> : null}
        <Chevron aria-hidden="true" className="size-4 text-brand-ink" />
      </span>
      <span className="sr-only">{MAP_TEXT.panelAction[step]}</span>
    </button>
  );
}
