"use client";

import { useEffect } from "react";

/** Cuánto hay que bajar antes de esconder el header, y cuánto mover el dedo para que cuente. */
const HIDE_AFTER_PX = 120;
const MIN_DELTA_PX = 8;

/**
 * En celular el header se esconde al bajar y vuelve al subir: así las tarjetas ganan alto.
 * Solo marca <html data-header-hidden>; el CSS (globals.css) decide que pase bajo 768px.
 */
export function HeaderScroll() {
  useEffect(() => {
    const root = document.documentElement;
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y < HIDE_AFTER_PX) {
        delete root.dataset.headerHidden;
      } else if (y - lastY > MIN_DELTA_PX) {
        root.dataset.headerHidden = "";
      } else if (lastY - y > MIN_DELTA_PX) {
        delete root.dataset.headerHidden;
      } else {
        return;
      }
      lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      delete root.dataset.headerHidden;
    };
  }, []);

  return null;
}
