"use client";

import { useActionState, useId, useState, type ReactNode } from "react";
import { ExternalLinkIcon, LoaderCircleIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/components/lib/utils";
import { INITIAL_RAFFLE_FORM_STATE, type RaffleFormState } from "./form-state";
import { RAFFLE_TEXT, RAFFLE_TIKTOK_URL } from "./messages";

type RaffleFormProps = {
  action: (prev: RaffleFormState, formData: FormData) => Promise<RaffleFormState>;
};

/** Formulario de participación. Muestra la confirmación cuando el servidor registra la participación. */
export function RaffleForm({ action }: RaffleFormProps) {
  const [state, formAction, isPending] = useActionState(action, INITIAL_RAFFLE_FORM_STATE);

  if (state.joined) return <RaffleJoinedMessage />;

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-lg leading-tight font-bold text-ink">{RAFFLE_TEXT.form.title}</h2>
      <form action={formAction} className="flex flex-col gap-4" noValidate>
        <RaffleFormFields fieldErrors={state.fieldErrors} />
        {state.error ? (
          <p role="alert" className="rounded-xl border border-destructive/40 bg-white px-3 py-2 text-sm text-destructive">
            {state.error}
          </p>
        ) : null}
        <Button
          type="submit"
          variant="brand"
          size="touch-lg"
          className="w-full"
          disabled={isPending}
          aria-busy={isPending || undefined}
        >
          {isPending ? (
            <>
              <LoaderCircleIcon aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
              {RAFFLE_TEXT.form.submitPending}
            </>
          ) : (
            RAFFLE_TEXT.form.submit
          )}
        </Button>
        <p className="text-xs leading-relaxed text-ink-muted">{RAFFLE_TEXT.form.privacy}</p>
      </form>
    </div>
  );
}

type RaffleFormFieldsProps = {
  fieldErrors?: RaffleFormState["fieldErrors"];
};

/** Campos con su etiqueta visible. Los valores se guardan en estado para que un error no los borre. */
function RaffleFormFields({ fieldErrors }: RaffleFormFieldsProps) {
  const id = useId();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  return (
    <>
      <RaffleTextField
        id={`${id}-full-name`}
        name="fullName"
        label={RAFFLE_TEXT.form.fullNameLabel}
        autoComplete="name"
        value={fullName}
        onChange={setFullName}
        error={fieldErrors?.fullName}
      />
      <RaffleTextField
        id={`${id}-phone`}
        name="phone"
        type="tel"
        label={RAFFLE_TEXT.form.phoneLabel}
        hint={RAFFLE_TEXT.form.phoneHint}
        inputMode="numeric"
        autoComplete="tel-national"
        value={phone}
        onChange={setPhone}
        error={fieldErrors?.phone}
      />
    </>
  );
}

type RaffleTextFieldProps = {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "tel";
  hint?: string;
  error?: string;
  inputMode?: "numeric" | "text";
  autoComplete: string;
};

/** Etiqueta, ayuda y error ligados al campo con aria-describedby y aria-invalid. */
function RaffleTextField({ id, name, label, value, onChange, type = "text", hint, error, inputMode, autoComplete }: RaffleTextFieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </Label>
      <Input
        id={id}
        name={name}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          "h-11 rounded-xl border-ink-muted bg-white px-3 text-base text-ink md:text-base focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/25",
          error && "border-destructive"
        )}
      />
      {hint ? (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="text-sm font-medium text-destructive">
      {children}
    </p>
  );
}

/** Confirmación tras participar, con el enlace a los resultados en TikTok. */
function RaffleJoinedMessage() {
  return (
    <div className="flex flex-col gap-4">
      <div role="status" className="flex flex-col gap-1.5">
        <p className="text-lg leading-tight font-bold text-ink">{RAFFLE_TEXT.form.registeredTitle}</p>
        <p className="text-base leading-relaxed text-ink">{RAFFLE_TEXT.form.registeredBody}</p>
      </div>
      <a
        href={RAFFLE_TIKTOK_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: "brand-outline", size: "touch-lg" }), "w-full")}
      >
        {RAFFLE_TEXT.form.tiktok}
        <ExternalLinkIcon aria-hidden="true" />
      </a>
    </div>
  );
}
