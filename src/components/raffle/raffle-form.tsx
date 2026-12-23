"use client";

import { useActionState, useId, useRef, useState, type FormEvent, type RefObject } from "react";
import { CheckIcon, CircleAlertIcon, ExternalLinkIcon, LoaderCircleIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/components/lib/utils";
import { INITIAL_RAFFLE_FORM_STATE, type RaffleFormState } from "./form-state";
import { checkFullName, checkPhone, isLiveIssue, PHONE_DIGITS } from "./field-validation";
import { RAFFLE_TEXT, RAFFLE_TIKTOK_URL } from "./messages";
import { RAFFLE_RANKING_HREF } from "./notice-state";
import { RaffleStepsGuide } from "./raffle-steps-guide";

type RaffleFormProps = {
  action: (prev: RaffleFormState, formData: FormData) => Promise<RaffleFormState>;
};

/** Formulario de participación. Muestra la confirmación cuando el servidor registra la participación. */
export function RaffleForm({ action }: RaffleFormProps) {
  const [state, formAction, isPending] = useActionState(action, INITIAL_RAFFLE_FORM_STATE);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [touched, setTouched] = useState({ fullName: false, phone: false });
  const [submitted, setSubmitted] = useState(false);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const nameCheck = checkFullName(fullName);
  const phoneCheck = checkPhone(phone);
  // "Sobra" o "mal" se marca al instante; "falta" solo tras salir del campo o al intentar enviar.
  const showNameIssue = nameCheck.issue !== null && (isLiveIssue(nameCheck.issue) || touched.fullName || submitted);
  const showPhoneIssue = phoneCheck.issue !== null && (isLiveIssue(phoneCheck.issue) || touched.phone || submitted);
  const fullNameProblem = showNameIssue && nameCheck.issue ? RAFFLE_TEXT.form.nameErrors[nameCheck.issue] : undefined;
  const phoneProblem = showPhoneIssue && phoneCheck.issue ? RAFFLE_TEXT.form.phoneErrors[phoneCheck.issue] : undefined;

  // El servidor valida igual; esto solo lleva el foco al primer campo con problema.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    setSubmitted(true);
    if (!nameCheck.valid) {
      event.preventDefault();
      fullNameRef.current?.focus();
    } else if (!phoneCheck.valid) {
      event.preventDefault();
      phoneRef.current?.focus();
    }
  }

  if (state.joined) return <RaffleJoinedMessage />;

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-lg leading-tight font-bold text-ink">{RAFFLE_TEXT.form.title}</h2>
      <form
        action={formAction}
        onSubmit={handleSubmit}
        onBlur={(event) => {
          const target = event.target;
          if (!(target instanceof HTMLInputElement)) return;
          if (target.name === "fullName" || target.name === "phone") {
            const field = target.name;
            setTouched((prev) => ({ ...prev, [field]: true }));
          }
        }}
        className="flex flex-col gap-4"
        noValidate
      >
        <RaffleFormFields
          fieldErrors={state.fieldErrors}
          fullNameRef={fullNameRef}
          phoneRef={phoneRef}
          fullNameProblem={fullNameProblem}
          phoneProblem={phoneProblem}
          fullNameValid={nameCheck.valid}
          phoneValid={phoneCheck.valid}
          fullName={fullName}
          phone={phone}
          onFullName={setFullName}
          onPhone={setPhone}
          phoneDigits={phoneCheck.digits}
        />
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
  fullNameRef: RefObject<HTMLInputElement | null>;
  phoneRef: RefObject<HTMLInputElement | null>;
  fullNameProblem: string | undefined;
  phoneProblem: string | undefined;
  fullNameValid: boolean;
  phoneValid: boolean;
  fullName: string;
  phone: string;
  onFullName: (value: string) => void;
  onPhone: (value: string) => void;
  phoneDigits: number;
};

/** Campos con su etiqueta visible. Los valores se guardan en estado para que un error no los borre. */
function RaffleFormFields(props: RaffleFormFieldsProps) {
  const id = useId();
  const { fieldErrors } = props;

  return (
    <>
      <RaffleTextField
        id={`${id}-full-name`}
        name="fullName"
        label={RAFFLE_TEXT.form.fullNameLabel}
        autoComplete="name"
        inputRef={props.fullNameRef}
        value={props.fullName}
        onChange={props.onFullName}
        error={props.fullNameProblem ?? fieldErrors?.fullName}
        validText={props.fullNameValid ? RAFFLE_TEXT.form.nameValid : undefined}
      />
      <RaffleTextField
        id={`${id}-phone`}
        name="phone"
        type="tel"
        label={RAFFLE_TEXT.form.phoneLabel}
        hint={RAFFLE_TEXT.form.phoneHint}
        inputMode="numeric"
        autoComplete="tel-national"
        inputRef={props.phoneRef}
        value={props.phone}
        onChange={props.onPhone}
        error={props.phoneProblem ?? fieldErrors?.phone}
        validText={props.phoneValid ? RAFFLE_TEXT.form.phoneValid : undefined}
        counter={props.phone === "" ? undefined : `${Math.min(props.phoneDigits, 99)}/${PHONE_DIGITS} ${RAFFLE_TEXT.form.phoneCount}`}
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
  inputRef: RefObject<HTMLInputElement | null>;
  type?: "text" | "tel";
  hint?: string;
  error?: string;
  /** Texto positivo cuando el valor ya es válido (con check, no solo color). */
  validText?: string;
  counter?: string;
  inputMode?: "numeric" | "text";
  autoComplete: string;
};

/** Etiqueta, ayuda y error ligados al campo con aria-describedby y aria-invalid. */
function RaffleTextField({ id, name, label, value, onChange, inputRef, type = "text", hint, error, validText, counter, inputMode, autoComplete }: RaffleTextFieldProps) {
  const hintId = `${id}-hint`;
  const statusId = `${id}-status`;
  const describedBy = [hint ? hintId : null, error || validText ? statusId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </Label>
      <Input
        ref={inputRef}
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
          error && "border-destructive bg-destructive/5 focus-visible:border-destructive focus-visible:ring-destructive/30",
          !error && validText && "border-brand-dark"
        )}
      />
      {hint ? (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      <div className="flex items-start justify-between gap-3">
        <p id={statusId} aria-live="polite" className="min-h-5 text-sm font-medium">
          {error ? (
            <span className="flex items-start gap-1.5 text-destructive">
              <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {error}
            </span>
          ) : validText ? (
            <span className="flex items-start gap-1.5 text-brand-ink">
              <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {validText}
            </span>
          ) : null}
        </p>
        {counter ? (
          <span aria-hidden="true" className={cn("shrink-0 text-xs tabular-nums", error ? "text-destructive" : "text-ink-muted")}>
            {counter}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Confirmación tras participar, con el enlace a los resultados en TikTok. */
function RaffleJoinedMessage() {
  return (
    <div className="flex flex-col gap-6">
      <div role="status" className="flex flex-col gap-1.5">
        <p className="text-lg leading-tight font-bold text-ink">{RAFFLE_TEXT.form.registeredTitle}</p>
        <p className="text-base leading-relaxed text-ink">{RAFFLE_TEXT.form.registeredBody}</p>
      </div>
      <RaffleStepsGuide variant="after" rankingHref={RAFFLE_RANKING_HREF} />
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
