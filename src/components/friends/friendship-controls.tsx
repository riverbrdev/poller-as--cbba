"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, UserPlus } from "lucide-react";
import type { FriendshipOperation, FriendshipState } from "@/application/ports/friendship-repository";
import { Button } from "@/components/ui/button";

export type FriendshipAction = (input: { username: string; operation: FriendshipOperation }) => Promise<{ ok: true } | { ok: false; error: string }>;

const errors: Record<string, string> = {
  rate_limited: "Demasiados intentos. Vuelve a intentarlo más tarde.",
  unauthenticated: "Inicia sesión para continuar.",
  username_required: "Elige tu nombre de usuario para continuar.",
  invalid_transition: "La solicitud cambió. Actualiza la página y vuelve a intentarlo.",
  disabled: "Amigos no está disponible por el momento.",
};

export function FriendshipControls({ username, state, action }: { username: string; state: FriendshipState; action: FriendshipAction }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);

  function run(operation: FriendshipOperation) {
    setError("");
    startTransition(async () => {
      try {
        const result = await action({ username, operation });
        if (!result.ok) {
          setError(errors[result.error] ?? "No se pudo completar la acción. Inténtalo de nuevo.");
          if (result.error === "invalid_transition") router.refresh();
          return;
        }
        setConfirmRemove(false);
        router.refresh();
      } catch {
        setError("No se pudo completar la acción. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <div className="min-w-0 space-y-2" aria-busy={pending}>
      <div className="flex flex-wrap items-center gap-2">
        {state === "none" && <Button size="touch" variant="brand" disabled={pending} onClick={() => run("send")}><UserPlus aria-hidden="true" />Añadir amigo</Button>}
        {state === "incoming" && <><Button size="touch" variant="brand" disabled={pending} onClick={() => run("accept")}>Aceptar</Button><Button size="touch" variant="brand-outline" disabled={pending} onClick={() => run("reject")}>Rechazar</Button></>}
        {state === "outgoing" && <><span className="text-sm font-semibold text-ink-muted">Solicitud enviada</span><Button size="touch" variant="brand-outline" disabled={pending} onClick={() => run("cancel")}>Cancelar</Button></>}
        {state === "friend" && <><span className="inline-flex items-center gap-1 text-sm font-bold text-brand-ink"><Check size={16} aria-hidden="true" />Amigos</span>{confirmRemove ? <><Button size="touch" variant="brand-outline" disabled={pending} onClick={() => run("remove")}>Confirmar eliminación</Button><Button size="touch" variant="ghost" disabled={pending} onClick={() => setConfirmRemove(false)}>Volver</Button></> : <Button size="touch" variant="ghost" disabled={pending} onClick={() => setConfirmRemove(true)}>Eliminar amigo</Button>}</>}
      </div>
      {error && <p role="alert" className="text-sm text-ink-muted">{error}</p>}
    </div>
  );
}
