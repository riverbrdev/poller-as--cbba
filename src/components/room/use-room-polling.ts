"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { roomSnapshotHref } from "@/components/navigation/routes";
import type { RoomSnapshot } from "./types";

const FAST_MS = 10_000;
const SLOW_MS = 30_000;
const IDLE_AFTER_MS = 5 * 60_000;

export type RoomConnection = "ok" | "offline" | "gone";

/**
 * Estado de la sala, consultado cada 10 s solo con la pantalla visible (30 s tras 5 min sin cambios).
 * Se detiene al cerrarse. `apply` guarda lo que devolvió un voto o un cierre y descarta las consultas
 * que habían salido antes, para que una respuesta atrasada no borre el voto recién hecho.
 */
export function useRoomPolling(token: string, initial: RoomSnapshot) {
  const [snapshot, setSnapshot] = useState(initial);
  const [connection, setConnection] = useState<RoomConnection>("ok");
  const version = useRef(0);
  const lastJson = useRef(JSON.stringify(initial));
  const changedAt = useRef(0);

  const store = useCallback((next: RoomSnapshot) => {
    const json = JSON.stringify(next);
    if (json === lastJson.current) return;
    lastJson.current = json;
    changedAt.current = Date.now();
    setSnapshot(next);
  }, []);

  const apply = useCallback(
    (next: RoomSnapshot) => {
      version.current += 1;
      store(next);
    },
    [store],
  );

  const isPolling = snapshot.status === "open" && connection !== "gone";

  useEffect(() => {
    if (!isPolling) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let request = 0;
    changedAt.current ||= Date.now();

    const poll = async () => {
      clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      const current = ++request;
      const startedAt = version.current;
      const isStale = () => stopped || current !== request;
      try {
        const response = await fetch(roomSnapshotHref(token), { cache: "no-store" });
        if (isStale()) return;
        if (response.status === 404) {
          setConnection("gone");
          return;
        }
        if (!response.ok) throw new Error(String(response.status));
        const next = (await response.json()) as RoomSnapshot;
        if (isStale()) return;
        setConnection("ok");
        if (startedAt === version.current) store(next);
      } catch {
        if (isStale()) return;
        setConnection("offline");
      }
      timer = setTimeout(poll, Date.now() - changedAt.current > IDLE_AFTER_MS ? SLOW_MS : FAST_MS);
    };

    const onVisibility = () => void poll();
    document.addEventListener("visibilitychange", onVisibility);
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isPolling, token, store]);

  return { snapshot, connection, apply };
}
