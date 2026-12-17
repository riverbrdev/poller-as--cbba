"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import { ExternalLink, MapPin, Search } from "lucide-react";
import { mapsSearchUrl } from "@/domain/restaurant/maps-search";
import { FormAlert } from "@/components/suggestion/form-alert";
import type { RestaurantFieldValues } from "@/components/suggestion/form-state";
import { RestaurantFields } from "@/components/suggestion/restaurant-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { REVIEW_TEXT, reviewErrorMessage } from "./messages";
import { PhotoPicker } from "./photo-picker";
import type { ReviewAction, ReviewOutcome, ReviewState } from "./review-state";

export type PendingSuggestion = {
  id: string;
  name: string;
  zone: string;
  address: string;
  mapsUrl: string | null;
  /** `@usuario` de quien la envió: el panel no muestra su nombre ni su correo (FR-019). */
  suggestedBy: string;
  /** Fecha de envío, ya como texto. */
  sentAt: string;
};

type SuggestionCardProps = {
  suggestion: PendingSuggestion;
  approve: ReviewAction;
  reject: ReviewAction;
  /** Avisa a la lista: la tarjeta desaparece al decidir y no puede mostrar el resultado ella misma. */
  onSettled: (outcome: ReviewOutcome, name: string) => void;
};

type Decision = { kind: "approve" | "reject"; formData: FormData };

/** Revisión de una sugerencia: los datos llegan cargados y se pueden corregir antes de publicar (FR-012). */
export function SuggestionCard({ suggestion, approve, reject, onSettled }: SuggestionCardProps) {
  const [values, setValues] = useState<RestaurantFieldValues>({
    name: suggestion.name,
    zone: suggestion.zone,
    address: suggestion.address,
    mapsUrl: suggestion.mapsUrl ?? "",
  });
  const [confirmingReject, setConfirmingReject] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const decide = async (_state: ReviewState, { kind, formData }: Decision): Promise<ReviewState> => {
    let result: ReviewState;
    try {
      result = await (kind === "approve" ? approve(formData) : reject(formData));
    } catch (error) {
      // Los avisos internos de Next (redirigir, página inexistente) siguen su camino. Si se cortó la conexión
      // o el envío no llegó, la ficha queda abierta con lo corregido.
      unstable_rethrow(error);
      return { status: "error", fieldErrors: {}, error: formData.has("photo") ? "photo_upload_failed" : "unexpected" };
    }
    if (result.status === "settled") {
      onSettled(result.outcome, kind === "approve" ? values.name.trim() : suggestion.name);
    }
    return result;
  };
  const [state, dispatch, pending] = useActionState(decide, { status: "idle" });
  // Después de decidir, la tarjeta queda bloqueada hasta que la lista se actualiza.
  const locked = pending || state.status === "settled";

  useEffect(() => {
    if (state.status === "error") {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [state]);

  const send = (kind: Decision["kind"], form: HTMLFormElement) => {
    const formData = new FormData(form);
    if (kind === "approve" && photo) {
      formData.set("photo", photo);
    }
    startTransition(() => dispatch({ kind, formData }));
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send("approve", event.currentTarget);
  };

  const titleId = `suggestion-${suggestion.id}-title`;
  return (
    <article aria-labelledby={titleId} className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <h3 id={titleId} className="text-xl font-extrabold break-words">
        {suggestion.name}
      </h3>
      <p className="mt-1 text-sm break-words text-ink-muted">{REVIEW_TEXT.sentBy(suggestion.suggestedBy, suggestion.sentAt)}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <MapsLink href={mapsSearchUrl(values.name, values.address)} icon={<Search aria-hidden="true" />}>
          {REVIEW_TEXT.searchInMaps}
        </MapsLink>
        {suggestion.mapsUrl ? (
          <MapsLink href={suggestion.mapsUrl} icon={<MapPin aria-hidden="true" />}>
            {REVIEW_TEXT.openReceivedLink}
          </MapsLink>
        ) : null}
      </div>

      <form ref={formRef} onSubmit={submit} noValidate className="mt-5 grid gap-5">
        <input type="hidden" name="suggestionId" value={suggestion.id} />
        <RestaurantFields
          idPrefix={`suggestion-${suggestion.id}`}
          values={values}
          errors={state.status === "error" ? state.fieldErrors : {}}
          onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
        />
        <PhotoPicker disabled={locked} onChange={setPhoto} onBusyChange={setPreparingPhoto} />
        {state.status === "error" && state.error ? <FormAlert>{reviewErrorMessage(state.error)}</FormAlert> : null}

        {confirmingReject ? (
          <div role="group" aria-label={REVIEW_TEXT.reject} className="rounded-xl bg-surface-soft p-4">
            <p className="text-sm font-semibold break-words">{REVIEW_TEXT.rejectQuestion(suggestion.name)}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="destructive"
                size="touch"
                disabled={locked}
                onClick={() => formRef.current && send("reject", formRef.current)}
              >
                {pending ? REVIEW_TEXT.rejecting : REVIEW_TEXT.confirmReject}
              </Button>
              {/* El foco va a Cancelar: un Enter de más no rechaza nada. */}
              <Button type="button" variant="brand-outline" size="touch" autoFocus disabled={locked} onClick={() => setConfirmingReject(false)}>
                {REVIEW_TEXT.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <Button type="submit" variant="brand" size="touch-lg" disabled={locked || preparingPhoto}>
              {pending ? REVIEW_TEXT.approving : REVIEW_TEXT.approve}
            </Button>
            <Button type="button" variant="brand-outline" size="touch-lg" disabled={locked} onClick={() => setConfirmingReject(true)}>
              {REVIEW_TEXT.reject}
            </Button>
          </div>
        )}
      </form>
    </article>
  );
}

function MapsLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "brand-soft", size: "touch" })}>
      {icon}
      {children}
      <span className="sr-only">{REVIEW_TEXT.newTab}</span>
      <ExternalLink aria-hidden="true" />
    </a>
  );
}
