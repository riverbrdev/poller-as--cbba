"use client";

import { useActionState, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, CircleAlertIcon, ClockIcon, SearchIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/components/lib/utils";
import { ADMIN_RAFFLE_TEXT } from "./messages";

/** Resultado de una acción del panel. El servidor devuelve `error` o `message`, nunca ambos. */
export type RaffleDrawState = {
  error?: string;
  message?: string;
};

type RaffleFormAction = (payload: FormData) => void;
type RaffleServerAction = (prev: RaffleDrawState, formData: FormData) => Promise<RaffleDrawState>;

export type RaffleAdminEntry = {
  id: string;
  fullName: string;
  phone: string;
  username: string;
  createdAtIso: string;
  confirmed: boolean;
};

export type RaffleAdminWinner = {
  id: string;
  fullName: string;
  phone: string;
  username: string | null;
  drawKind: "initial" | "replacement";
  drawnAtIso: string;
  claimDeadlineIso: string;
  status: "pending" | "claimed" | "expired";
  hasReplacement: boolean;
};

export type RaffleAdminPanelProps = {
  totalEntries: number;
  confirmedEntries: number;
  page: number;
  pageSize: number;
  query: string;
  entries: RaffleAdminEntry[];
  winners: RaffleAdminWinner[];
  closed: boolean;
  hasInitialDraw: boolean;
  prizeCount: number;
  /** Sorteo inicial de todos los pollos. */
  drawAction: RaffleServerAction;
  /** Sortea el reemplazo de un ganador vencido (campos winnerId y reason). */
  replacementAction: RaffleServerAction;
  /** Marca un ganador como reclamado (campo winnerId). */
  claimAction: RaffleServerAction;
  /** Rutas de la sección; así el panel no fija rutas. */
  hrefs: { base: string };
};

const INITIAL_DRAW_STATE: RaffleDrawState = {};

// Fecha y hora en Bolivia, sin importar la zona del navegador del admin.
const BOLIVIA_DATE_TIME = new Intl.DateTimeFormat("es-BO", {
  timeZone: "America/La_Paz",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatBoliviaDateTime(iso: string): string {
  return BOLIVIA_DATE_TIME.format(new Date(iso));
}

/** Panel de administración del sorteo: contadores, sorteo, ganadores y participantes. */
export function RaffleAdminPanel(props: RaffleAdminPanelProps) {
  return (
    <div className="flex flex-col gap-8">
      <RaffleCounters totalEntries={props.totalEntries} confirmedEntries={props.confirmedEntries} />
      <RaffleDrawSection
        closed={props.closed}
        hasInitialDraw={props.hasInitialDraw}
        confirmedEntries={props.confirmedEntries}
        prizeCount={props.prizeCount}
        drawAction={props.drawAction}
      />
      <RaffleWinnersSection
        winners={props.winners}
        claimAction={props.claimAction}
        replacementAction={props.replacementAction}
      />
      <RaffleEntriesSection
        entries={props.entries}
        page={props.page}
        pageSize={props.pageSize}
        query={props.query}
        hrefs={props.hrefs}
      />
    </div>
  );
}

type RaffleCountersProps = {
  totalEntries: number;
  confirmedEntries: number;
};

function RaffleCounters({ totalEntries, confirmedEntries }: RaffleCountersProps) {
  return (
    <dl className="grid grid-cols-2 gap-3">
      <div className="rounded-2xl border border-line bg-white p-4">
        <dt className="text-xs font-semibold text-ink-muted">{ADMIN_RAFFLE_TEXT.counters.entries}</dt>
        <dd className="text-3xl font-black tabular-nums">{totalEntries}</dd>
      </div>
      <div className="rounded-2xl border border-line bg-white p-4">
        <dt className="text-xs font-semibold text-ink-muted">{ADMIN_RAFFLE_TEXT.counters.confirmed}</dt>
        <dd className="text-3xl font-black tabular-nums">{confirmedEntries}</dd>
        <dd className="mt-1 text-xs leading-snug text-ink-muted">{ADMIN_RAFFLE_TEXT.counters.confirmedHint}</dd>
      </div>
    </dl>
  );
}

type RaffleDrawSectionProps = {
  closed: boolean;
  hasInitialDraw: boolean;
  confirmedEntries: number;
  prizeCount: number;
  drawAction: RaffleServerAction;
};

/**
 * Sorteo inicial. Es irreversible: el botón abre un diálogo que pide confirmar.
 * El diálogo se oculta cuando llega un mensaje de éxito; el mensaje se muestra fuera.
 */
function RaffleDrawSection({ closed, hasInitialDraw, confirmedEntries, prizeCount, drawAction }: RaffleDrawSectionProps) {
  const [state, formAction, isPending] = useActionState(drawAction, INITIAL_DRAW_STATE);
  const [isDialogRequested, setDialogRequested] = useState(false);
  const isDialogOpen = isDialogRequested && !state.message;
  const canDraw = closed && !hasInitialDraw;

  return (
    <section aria-labelledby="raffle-draw-title" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 id="raffle-draw-title" className="text-lg leading-tight font-bold text-ink">
        {ADMIN_RAFFLE_TEXT.draw.title}
      </h2>
      {hasInitialDraw ? <p className="text-sm text-ink-muted">{ADMIN_RAFFLE_TEXT.draw.alreadyDone}</p> : null}
      {!hasInitialDraw && !closed ? <p className="text-sm text-ink-muted">{ADMIN_RAFFLE_TEXT.draw.notClosed}</p> : null}
      {canDraw && confirmedEntries < prizeCount ? (
        <p className="rounded-xl bg-surface-soft p-3 text-sm leading-relaxed font-semibold text-ink">
          {ADMIN_RAFFLE_TEXT.draw.fewerThanPrizes(confirmedEntries, prizeCount)}
        </p>
      ) : null}
      {canDraw ? (
        <Button
          type="button"
          variant="brand"
          size="touch-lg"
          className="w-full sm:w-auto"
          onClick={() => setDialogRequested(true)}
        >
          {ADMIN_RAFFLE_TEXT.draw.prizes(prizeCount)}
        </Button>
      ) : null}
      {state.message ? (
        <p role="status" className="text-sm font-semibold text-brand-ink">
          {state.message}
        </p>
      ) : null}

      <Dialog open={isDialogOpen} onOpenChange={setDialogRequested}>
        <DialogContent closeLabel={ADMIN_RAFFLE_TEXT.close}>
          <form action={formAction} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{ADMIN_RAFFLE_TEXT.draw.dialogTitle}</DialogTitle>
              <DialogDescription>
                {ADMIN_RAFFLE_TEXT.draw.dialogDescription(prizeCount, confirmedEntries)}
              </DialogDescription>
            </DialogHeader>
            {state.error ? (
              <p role="alert" className="rounded-xl border border-destructive/40 bg-white px-3 py-2 text-sm text-destructive">
                {state.error}
              </p>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="brand-outline"
                size="touch"
                className="w-full sm:w-auto"
                disabled={isPending}
                onClick={() => setDialogRequested(false)}
              >
                {ADMIN_RAFFLE_TEXT.draw.cancel}
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="touch"
                className="w-full bg-destructive text-white hover:bg-destructive/90 sm:w-auto"
                disabled={isPending}
                aria-busy={isPending || undefined}
              >
                {isPending ? ADMIN_RAFFLE_TEXT.draw.pending : ADMIN_RAFFLE_TEXT.draw.confirm}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

type RaffleWinnersSectionProps = {
  winners: RaffleAdminWinner[];
  claimAction: RaffleServerAction;
  replacementAction: RaffleServerAction;
};

/** Lista de ganadores con sus acciones: reclamar, o sortear reemplazo si el premio venció. */
function RaffleWinnersSection({ winners, claimAction, replacementAction }: RaffleWinnersSectionProps) {
  const [claimState, claimFormAction, isClaimPending] = useActionState(claimAction, INITIAL_DRAW_STATE);
  const [replacementState, replacementFormAction, isReplacementPending] = useActionState(
    replacementAction,
    INITIAL_DRAW_STATE
  );

  return (
    <section aria-labelledby="raffle-winners-title" className="flex flex-col gap-4">
      <h2 id="raffle-winners-title" className="text-lg leading-tight font-bold text-ink">
        {ADMIN_RAFFLE_TEXT.winners.title}
      </h2>
      <ActionFeedback state={claimState} />
      <ActionFeedback state={replacementState} />
      {winners.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-5 text-sm text-ink-muted">
          {ADMIN_RAFFLE_TEXT.winners.empty}
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {winners.map((winner) => (
            <RaffleWinnerCard
              key={winner.id}
              winner={winner}
              claimFormAction={claimFormAction}
              isClaimPending={isClaimPending}
              replacementFormAction={replacementFormAction}
              isReplacementPending={isReplacementPending}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Mensaje de éxito o de error de una acción del panel, con el rol que anuncian los lectores. */
function ActionFeedback({ state }: { state: RaffleDrawState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-xl border border-destructive/40 bg-white px-3 py-2 text-sm text-destructive">
        {state.error}
      </p>
    );
  }
  if (state.message) {
    return (
      <p role="status" className="text-sm font-semibold text-brand-ink">
        {state.message}
      </p>
    );
  }
  return null;
}

type RaffleWinnerCardProps = {
  winner: RaffleAdminWinner;
  claimFormAction: RaffleFormAction;
  isClaimPending: boolean;
  replacementFormAction: RaffleFormAction;
  isReplacementPending: boolean;
};

const WINNER_STATUS_ICON = {
  pending: ClockIcon,
  claimed: CheckIcon,
  expired: CircleAlertIcon,
} as const;

const WINNER_STATUS_CLASS = {
  pending: "bg-surface-soft text-ink",
  claimed: "bg-brand-soft text-brand-ink",
  expired: "bg-white text-destructive border border-destructive/40",
} as const;

function RaffleWinnerCard({
  winner,
  claimFormAction,
  isClaimPending,
  replacementFormAction,
  isReplacementPending,
}: RaffleWinnerCardProps) {
  const StatusIcon = WINNER_STATUS_ICON[winner.status];

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold break-words">{winner.fullName}</p>
          <p className="text-sm tabular-nums text-ink-muted">{winner.phone}</p>
          <p className="text-sm break-all text-ink-muted">
            {winner.username ? `@${winner.username}` : ADMIN_RAFFLE_TEXT.winners.noUsername}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
            WINNER_STATUS_CLASS[winner.status]
          )}
        >
          <StatusIcon aria-hidden="true" className="size-3.5 shrink-0" />
          {ADMIN_RAFFLE_TEXT.winners.status[winner.status]}
        </span>
      </div>
      <p className="text-xs text-ink-muted">
        {ADMIN_RAFFLE_TEXT.winners.kind[winner.drawKind]}
        {winner.status === "pending"
          ? ` · ${ADMIN_RAFFLE_TEXT.winners.claimDeadline(formatBoliviaDateTime(winner.claimDeadlineIso))}`
          : null}
        {winner.status === "expired"
          ? ` · ${ADMIN_RAFFLE_TEXT.winners.expiredOn(formatBoliviaDateTime(winner.claimDeadlineIso))}`
          : null}
      </p>
      <WinnerActions
        winner={winner}
        claimFormAction={claimFormAction}
        isClaimPending={isClaimPending}
        replacementFormAction={replacementFormAction}
        isReplacementPending={isReplacementPending}
      />
    </li>
  );
}

type WinnerActionsProps = Pick<
  RaffleWinnerCardProps,
  "winner" | "claimFormAction" | "isClaimPending" | "replacementFormAction" | "isReplacementPending"
>;

/** Acciones según el estado: pendiente se marca reclamado; vencido puede tener reemplazo. */
function WinnerActions({
  winner,
  claimFormAction,
  isClaimPending,
  replacementFormAction,
  isReplacementPending,
}: WinnerActionsProps) {
  if (winner.status === "pending") {
    return (
      <form action={claimFormAction}>
        <input type="hidden" name="winnerId" value={winner.id} />
        <Button
          type="submit"
          variant="brand-outline"
          size="touch"
          className="w-full"
          disabled={isClaimPending}
          aria-busy={isClaimPending || undefined}
        >
          {isClaimPending ? ADMIN_RAFFLE_TEXT.winners.claimPending : ADMIN_RAFFLE_TEXT.winners.claim}
        </Button>
      </form>
    );
  }

  if (winner.status === "expired" && winner.hasReplacement) {
    return <p className="text-sm text-ink-muted">{ADMIN_RAFFLE_TEXT.winners.replaced}</p>;
  }

  if (winner.status === "expired") {
    return <ReplacementForm winnerId={winner.id} action={replacementFormAction} isPending={isReplacementPending} />;
  }

  return null;
}

type ReplacementFormProps = {
  winnerId: string;
  action: RaffleFormAction;
  isPending: boolean;
};

/** Razón obligatoria de 5 a 200 caracteres. La valida el navegador y también el servidor. */
function ReplacementForm({ winnerId, action, isPending }: ReplacementFormProps) {
  const id = useId();
  const reasonId = `${id}-reason`;
  const hintId = `${id}-hint`;

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="winnerId" value={winnerId} />
      <Label htmlFor={reasonId} className="text-sm font-semibold text-ink">
        {ADMIN_RAFFLE_TEXT.winners.reasonLabel}
      </Label>
      <Input
        id={reasonId}
        name="reason"
        required
        minLength={5}
        maxLength={200}
        aria-describedby={hintId}
        className="h-11 rounded-xl border-ink-muted bg-white px-3 text-base text-ink md:text-base"
      />
      <p id={hintId} className="text-xs text-ink-muted">
        {ADMIN_RAFFLE_TEXT.winners.reasonHint}
      </p>
      <Button
        type="submit"
        variant="brand"
        size="touch"
        className="w-full"
        disabled={isPending}
        aria-busy={isPending || undefined}
      >
        {isPending ? ADMIN_RAFFLE_TEXT.winners.replacePending : ADMIN_RAFFLE_TEXT.winners.replace}
      </Button>
    </form>
  );
}

type RaffleEntriesSectionProps = {
  entries: RaffleAdminEntry[];
  page: number;
  pageSize: number;
  query: string;
  hrefs: { base: string };
};

/** Buscador por GET y lista de participantes. La paginación sigue las rutas de hrefs.base. */
function RaffleEntriesSection({ entries, page, pageSize, query, hrefs }: RaffleEntriesSectionProps) {
  const id = useId();
  const searchId = `${id}-search`;
  // Sin conteo de resultados filtrados: si la página está llena, puede haber una siguiente.
  const hasNext = entries.length === pageSize;
  const hasPrevious = page > 1;

  return (
    <section aria-labelledby="raffle-entries-title" className="flex flex-col gap-4">
      <h2 id="raffle-entries-title" className="text-lg leading-tight font-bold text-ink">
        {ADMIN_RAFFLE_TEXT.entries.title}
      </h2>
      <form action={hrefs.base} method="get" role="search" className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Label htmlFor={searchId} className="text-sm font-semibold text-ink">
            {ADMIN_RAFFLE_TEXT.search.label}
          </Label>
          <Input
            id={searchId}
            name="q"
            type="search"
            defaultValue={query}
            autoComplete="off"
            className="h-11 rounded-xl border-ink-muted bg-white px-3 text-base text-ink md:text-base"
          />
        </div>
        <Button type="submit" variant="brand-outline" size="touch" className="w-full sm:w-auto">
          <SearchIcon aria-hidden="true" />
          {ADMIN_RAFFLE_TEXT.search.submit}
        </Button>
      </form>

      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-5 text-sm text-ink-muted">
          {query ? ADMIN_RAFFLE_TEXT.entries.emptySearch : ADMIN_RAFFLE_TEXT.entries.empty}
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <RaffleEntryCard key={entry.id} entry={entry} />
          ))}
        </ul>
      )}

      {hasPrevious || hasNext ? (
        <nav aria-label={ADMIN_RAFFLE_TEXT.pagination.label} className="flex items-center justify-between gap-3">
          <PaginationLink
            href={buildListHref(hrefs.base, query, page - 1)}
            disabled={!hasPrevious}
            icon={<ChevronLeftIcon aria-hidden="true" />}
            label={ADMIN_RAFFLE_TEXT.pagination.previous}
          />
          <p className="text-sm text-ink-muted">
            {ADMIN_RAFFLE_TEXT.pagination.page(page)}
          </p>
          <PaginationLink
            href={buildListHref(hrefs.base, query, page + 1)}
            disabled={!hasNext}
            icon={<ChevronRightIcon aria-hidden="true" />}
            label={ADMIN_RAFFLE_TEXT.pagination.next}
            iconAfter
          />
        </nav>
      ) : null}
    </section>
  );
}

type RaffleEntryCardProps = {
  entry: RaffleAdminEntry;
};

function RaffleEntryCard({ entry }: RaffleEntryCardProps) {
  return (
    <li className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 font-semibold break-words">{entry.fullName}</p>
        <EntryStatusBadge confirmed={entry.confirmed} />
      </div>
      <p className="text-sm tabular-nums text-ink-muted">{entry.phone}</p>
      <p className="text-sm break-all text-ink-muted">@{entry.username}</p>
      <p className="text-xs text-ink-muted">
        {ADMIN_RAFFLE_TEXT.entries.joinedOn(formatBoliviaDateTime(entry.createdAtIso))}
      </p>
    </li>
  );
}

/** Texto y icono, no solo color: "Confirmada" o "Falta cumplir requisitos". */
function EntryStatusBadge({ confirmed }: { confirmed: boolean }) {
  const Icon = confirmed ? CheckIcon : ClockIcon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        confirmed ? "bg-brand-soft text-brand-ink" : "bg-surface-soft text-ink"
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {confirmed ? ADMIN_RAFFLE_TEXT.entries.confirmed : ADMIN_RAFFLE_TEXT.entries.pending}
    </span>
  );
}

type PaginationLinkProps = {
  href: string;
  disabled: boolean;
  icon: ReactNode;
  label: string;
  iconAfter?: boolean;
};

/** Enlace de paginación de 44px; deshabilitado se muestra como texto, sin enlace. */
function PaginationLink({ href, disabled, icon, label, iconAfter = false }: PaginationLinkProps) {
  const content = (
    <>
      {iconAfter ? null : icon}
      {label}
      {iconAfter ? icon : null}
    </>
  );

  if (disabled) {
    return (
      <span aria-disabled="true" className="inline-flex min-h-11 items-center gap-1 px-3 text-sm text-ink-muted/60">
        {content}
      </span>
    );
  }

  return (
    <Link href={href} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "gap-1")}>
      {content}
    </Link>
  );
}

/** Ruta de la lista con búsqueda y página. La página 1 no lleva parámetro. */
function buildListHref(base: string, query: string, page: number): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const queryString = params.toString();
  return queryString ? `${base}?${queryString}` : base;
}
