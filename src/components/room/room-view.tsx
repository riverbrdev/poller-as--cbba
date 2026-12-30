"use client";

import { type FormEvent, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { ROOMS_HREF, roomSnapshotHref } from "@/components/navigation/routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NICKNAME_MAX_LENGTH } from "@/domain/room/room";
import { CloseRoomButton } from "./close-room-button";
import { OptionLinks, OptionTally } from "./room-option-parts";
import { formatRoomTime, isNicknameError, ROOM_TEXT, voteErrorMessage } from "./room-messages";
import { RoomResults } from "./room-results";
import { RoomThumb } from "./room-thumb";
import { ShareRoomButton } from "./share-room-button";
import type { CloseRoom, RoomSnapshot, RoomViewer, VoteRoom } from "./types";
import { useRoomPolling } from "./use-room-polling";

type RoomViewProps = {
  token: string;
  initialSnapshot: RoomSnapshot;
  initialViewer: RoomViewer;
  voteRoom: VoteRoom;
  closeRoom: CloseRoom;
};

type VoteError = Parameters<typeof voteErrorMessage>[0];

export function RoomView({ token, initialSnapshot, initialViewer, voteRoom, closeRoom }: RoomViewProps) {
  const { snapshot, connection, apply } = useRoomPolling(token, initialSnapshot);
  const [viewer, setViewer] = useState(initialViewer);
  const [selected, setSelected] = useState(initialViewer.selected);
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<VoteError | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSending, startTransition] = useTransition();
  const nicknameInput = useRef<HTMLInputElement>(null);

  const isOpen = snapshot.status === "open";
  const hasVoted = viewer.selected.length > 0;
  const canVote = isOpen && connection !== "gone" && (hasVoted || !snapshot.isFull);
  const needsNickname = !viewer.isCreator && viewer.nickname === null;
  const available = new Set(snapshot.options.filter((option) => option.available).map((option) => option.slug));
  const chosen = selected.filter((slug) => available.has(slug));
  const inviteFirst = viewer.isCreator && snapshot.participantCount === 0;

  const fail = (next: VoteError) => {
    setError(next);
    if (isNicknameError(next)) nicknameInput.current?.focus();
  };

  const toggle = (slug: string) => {
    setSelected((current) => (current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]));
    setSaved(false);
    setError(null);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);
    if (needsNickname && !nickname.trim()) return fail("nickname_required");
    if (chosen.length === 0) return fail("nothing_selected");
    setError(null);
    startTransition(async () => {
      try {
        const result = await voteRoom({ token, nickname: needsNickname ? nickname : undefined, selected: chosen });
        if (!result.ok) {
          // La sala cambió (se cerró o se llenó): se trae el estado al día.
          if (result.error === "closed" || result.error === "full" || result.error === "option_unavailable") {
            const response = await fetch(roomSnapshotHref(token), { cache: "no-store" });
            if (response.ok) apply((await response.json()) as RoomSnapshot);
          }
          // Se perdió la cookie o la sesión: el servidor ya no reconoce el voto anterior.
          if (result.error === "nickname_required") setViewer({ isCreator: false, nickname: null, selected: [] });
          // Sin cupo para alguien que no está en la sala: no se le sigue ofreciendo votar.
          if (result.error === "full") setViewer((current) => ({ ...current, selected: [] }));
          fail(result.error);
          return;
        }
        apply(result.snapshot);
        setViewer(result.viewer);
        setSelected(result.viewer.selected);
        setSaved(true);
      } catch (caught) {
        unstable_rethrow(caught);
        fail("network");
      }
    });
  };

  return (
    <div className="flex flex-1 flex-col">
      {viewer.isCreator ? (
        <Link href={ROOMS_HREF} className="-mt-2 mb-1 inline-flex min-h-11 items-center gap-1 self-start text-sm font-bold text-brand-ink">
          <ChevronLeft aria-hidden="true" className="size-4" />
          {ROOM_TEXT.myRooms}
        </Link>
      ) : null}
      <h1 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{ROOM_TEXT.title}</h1>
      <p className="mt-1 text-sm text-ink-muted" aria-live="polite">
        {ROOM_TEXT.people(snapshot.participantCount)}
        {" · "}
        {isOpen ? ROOM_TEXT.closesAt(formatRoomTime(snapshot.expiresAt)) : ROOM_TEXT.closed}
      </p>
      {connection !== "ok" ? (
        <p role="alert" className="mt-3 rounded-xl border border-line-strong bg-white p-3 text-sm font-semibold">
          {connection === "gone" ? ROOM_TEXT.gone : ROOM_TEXT.offline}
        </p>
      ) : null}
      {error === "closed" && !isOpen ? (
        <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{voteErrorMessage(error)}</p>
      ) : null}

      {!isOpen ? (
        <RoomResults snapshot={snapshot} />
      ) : (
        <>
          <div className="mt-4">
            <ShareRoomButton primary={inviteFirst && chosen.length === 0} />
          </div>

          <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
            {canVote && needsNickname ? (
              <div className="mt-5">
                <Label htmlFor="nickname" className="text-sm font-bold">{ROOM_TEXT.nicknameLabel}</Label>
                <Input
                  ref={nicknameInput}
                  id="nickname"
                  value={nickname}
                  onChange={(event) => {
                    setNickname(event.target.value);
                    setError(null);
                  }}
                  maxLength={NICKNAME_MAX_LENGTH}
                  autoComplete="nickname"
                  // Si el campo aparece porque se perdió la cookie, se lleva el foco.
                  autoFocus={error === "nickname_required"}
                  enterKeyHint="done"
                  aria-invalid={error !== null && isNicknameError(error)}
                  aria-describedby="nickname-hint"
                  className="mt-1.5 h-12 rounded-xl border-line-strong bg-white text-base md:text-base"
                />
                <p id="nickname-hint" className="mt-1 text-xs text-ink-muted">{ROOM_TEXT.nicknameHint}</p>
              </div>
            ) : null}

            <p className="mt-5 text-sm font-bold wrap-anywhere">
              {!canVote
                ? connection === "gone" ? null : ROOM_TEXT.full
                : viewer.nickname
                  ? `${ROOM_TEXT.votingAs(viewer.nickname)}. ${ROOM_TEXT.lead}`
                  : viewer.isCreator
                    ? `${ROOM_TEXT.lead} ${ROOM_TEXT.creatorHint}`
                    : ROOM_TEXT.lead}
            </p>

            <ul className="mt-3 mb-4 space-y-3">
              {snapshot.options.map((option) => {
                const checked = chosen.includes(option.slug);
                const disabled = !canVote || !option.available;
                const Row = canVote ? "label" : "div";
                return (
                  <li
                    key={option.slug}
                    className={cn(
                      "rounded-2xl border bg-white p-3 shadow-soft transition-colors",
                      checked && canVote ? "border-brand-ink bg-brand-soft" : "border-line",
                    )}
                  >
                    <Row className={cn("block", !disabled && "cursor-pointer")}>
                      <span className={cn("flex items-center gap-3", !option.available && "opacity-60")}>
                        <RoomThumb photoUrl={option.photoUrl} />
                        <span className="min-w-0 flex-1">
                          <span className="block leading-snug font-extrabold wrap-anywhere">{option.name}</span>
                          <span className="block text-xs text-ink-muted wrap-anywhere">
                            {option.available ? option.zone : ROOM_TEXT.unavailable}
                          </span>
                        </span>
                        {canVote ? (
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() => toggle(option.slug)}
                            aria-label={option.name}
                            className="size-7 shrink-0 accent-brand-dark"
                          />
                        ) : null}
                      </span>
                      <OptionTally voters={option.voters} total={snapshot.participantCount} />
                    </Row>
                    {option.available ? <OptionLinks option={option} /> : null}
                  </li>
                );
              })}
            </ul>

            {viewer.isCreator ? (
              <div className="mb-4">
                <CloseRoomButton token={token} closeRoom={closeRoom} onClosed={apply} />
              </div>
            ) : null}

            {canVote ? (
              <div className="sticky bottom-0 z-30 -mx-4 mt-auto border-t border-line bg-cream px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
                {error && error !== "closed" ? (
                  <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{voteErrorMessage(error)}</p>
                ) : null}
                <p role="status" className="mb-2 text-sm font-semibold text-brand-ink empty:hidden">{saved ? ROOM_TEXT.saved : ""}</p>
                <Button type="submit" variant={inviteFirst && chosen.length === 0 ? "brand-outline" : "brand"} size="touch-lg" className="w-full" disabled={isSending}>
                  {isSending ? ROOM_TEXT.sending : hasVoted ? ROOM_TEXT.change : ROOM_TEXT.send}
                </Button>
              </div>
            ) : null}
          </form>
        </>
      )}
    </div>
  );
}
