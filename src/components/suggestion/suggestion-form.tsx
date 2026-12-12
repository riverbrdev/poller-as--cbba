"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { CircleCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormAlert } from "./form-alert";
import { EMPTY_FIELDS, type SuggestionFormState } from "./form-state";
import { SUGGESTION_TEXT, suggestionMessage } from "./messages";
import { RestaurantFields } from "./restaurant-fields";

type SuggestionFormProps = {
  action: (state: SuggestionFormState, formData: FormData) => Promise<SuggestionFormState>;
  rankingHref: string;
};

/** "Sugerir otra" monta un formulario nuevo: así el estado de la acción anterior no queda pegado. */
export function SuggestionForm(props: SuggestionFormProps) {
  const [round, setRound] = useState(0);
  return <SuggestionRound key={round} {...props} onRestart={() => setRound((current) => current + 1)} />;
}

function SuggestionRound({ action, rankingHref, onRestart }: SuggestionFormProps & { onRestart: () => void }) {
  const [state, formAction, pending] = useActionState(action, { status: "idle" });
  const [values, setValues] = useState(EMPTY_FIELDS);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.status === "error" ? state.fieldErrors : {};

  useEffect(() => {
    if (state.status === "error") {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [state]);

  // Con `action` a secas, React vacía el formulario al terminar; así se conserva lo escrito si hay un error.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };

  if (state.status === "sent") {
    return <SuggestionSent rankingHref={rankingHref} onRestart={onRestart} />;
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={submit} noValidate className="grid gap-6">
      <RestaurantFields
        idPrefix="suggestion"
        values={values}
        errors={errors}
        onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
      />
      {state.status === "error" && state.error ? <FormAlert>{suggestionMessage(state.error)}</FormAlert> : null}
      <Button type="submit" variant="brand" size="touch-lg" disabled={pending} className="w-full">
        {pending ? SUGGESTION_TEXT.submitting : SUGGESTION_TEXT.submit}
      </Button>
    </form>
  );
}

function SuggestionSent({ rankingHref, onRestart }: { rankingHref: string; onRestart: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  // El formulario desaparece: el foco pasa al mensaje para que el teclado y el lector de pantalla no se pierdan.
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <div role="status" className="flex flex-col items-center text-center">
      <CircleCheck size={40} className="text-brand" aria-hidden="true" />
      <h2 ref={titleRef} tabIndex={-1} className="mt-3 text-2xl font-black tracking-tight outline-none">
        {SUGGESTION_TEXT.sentTitle}
      </h2>
      <p className="mt-2 text-base leading-7 text-ink-muted">{SUGGESTION_TEXT.sentLead}</p>
      <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
        <Link href={rankingHref} className={buttonVariants({ variant: "brand", size: "touch-lg" })}>
          {SUGGESTION_TEXT.viewRanking}
        </Link>
        <Button type="button" variant="brand-outline" size="touch-lg" onClick={onRestart}>
          {SUGGESTION_TEXT.suggestAnother}
        </Button>
      </div>
    </div>
  );
}
