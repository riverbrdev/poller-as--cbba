"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { Dices, Search, X } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { roomHref } from "@/components/navigation/routes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { pickRandomOptions, ROOM_MAX_OPTIONS, ROOM_MIN_OPTIONS } from "@/domain/room/room";
import { CREATE_TEXT, createErrorMessage } from "./create-messages";
import { formatRoomTime, ROOM_TEXT } from "./room-messages";
import { RoomThumb } from "./room-thumb";
import type { CloseRoom, CreateRoom, MyRoom, RoomCandidate } from "./types";

const RANDOM_COUNT = 3;

const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const randomInt = (maxExclusive: number) => Math.floor(Math.random() * maxExclusive);

type CreateRoomFormProps = { candidates: RoomCandidate[]; createRoom: CreateRoom; closeRoom: CloseRoom };

export function CreateRoomForm({ candidates, createRoom, closeRoom }: CreateRoomFormProps) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [openRooms, setOpenRooms] = useState<MyRoom[]>([]);
  const [isCreating, startCreating] = useTransition();

  const favoriteCount = candidates.filter((item) => item.isFavorite).length;
  const needle = normalize(query.trim());
  const visible = candidates.filter(
    (item) =>
      (!onlyFavorites || item.isFavorite) &&
      normalize(`${item.name} ${item.zone} ${CATEGORY_TEXT[item.category].name}`).includes(needle),
  );
  const chosen = selected.flatMap((slug) => candidates.filter((item) => item.slug === slug));
  const isAtLimit = selected.length >= ROOM_MAX_OPTIONS;
  const remaining = visible.filter((item) => !selected.includes(item.slug));

  const change = (next: string[]) => {
    setSelected(next);
    setError("");
    setNotice("");
  };
  const toggle = (slug: string) =>
    change(selected.includes(slug) ? selected.filter((item) => item !== slug) : [...selected, slug]);
  // Nunca quita lo ya elegido: completa hasta 3 y después suma de a uno.
  const addRandom = () => {
    const count = Math.max(1, RANDOM_COUNT - selected.length);
    change([...selected, ...pickRandomOptions(remaining, count, randomInt).map((item) => item.slug)]);
  };

  const submit = () => {
    setNotice("");
    if (selected.length < ROOM_MIN_OPTIONS) {
      setError(createErrorMessage("invalid_options"));
      return;
    }
    setError("");
    startCreating(async () => {
      try {
        const result = await createRoom({ slugs: selected });
        if (result.ok) router.push(roomHref(result.token));
        else if (result.error === "too_many_rooms") setOpenRooms(result.openRooms);
        else setError(createErrorMessage(result.error));
      } catch (caught) {
        unstable_rethrow(caught);
        setError(createErrorMessage("network"));
      }
    });
  };

  if (candidates.length === 0) {
    return <p className="rounded-2xl border border-line bg-white p-5 text-sm text-ink-muted">{CREATE_TEXT.noRestaurants}</p>;
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted" />
        <Input
          type="search"
          aria-label={CREATE_TEXT.searchLabel}
          placeholder={CREATE_TEXT.searchLabel}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-12 rounded-xl border-line-strong bg-white pl-10 text-base md:text-base"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {[false, true].map((favorites) => (
          <button
            key={String(favorites)}
            type="button"
            aria-pressed={onlyFavorites === favorites}
            onClick={() => setOnlyFavorites(favorites)}
            className="min-h-11 rounded-full border border-line-strong bg-white px-4 text-sm font-bold text-ink-muted aria-pressed:border-brand-ink aria-pressed:bg-brand-soft aria-pressed:text-brand-ink"
          >
            {favorites ? CREATE_TEXT.favorites(favoriteCount) : CREATE_TEXT.all}
          </button>
        ))}
        <Button
          variant="brand-outline"
          size="touch"
          className="ml-auto rounded-full px-3"
          onClick={addRandom}
          disabled={isAtLimit || remaining.length === 0}
          aria-label={selected.length === 0 ? CREATE_TEXT.randomThreeLabel : CREATE_TEXT.randomOneLabel}
        >
          <Dices aria-hidden="true" />
          {CREATE_TEXT.random}
        </Button>
      </div>

      {visible.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-line bg-white p-5 text-sm text-ink-muted">
          {onlyFavorites && favoriteCount === 0 ? CREATE_TEXT.noFavorites : CREATE_TEXT.noResults}
        </p>
      ) : (
        <ul className="mt-4 grid gap-2 md:grid-cols-2">
          {visible.map((item) => {
            const checked = selected.includes(item.slug);
            return (
              <li key={item.slug} className="flex">
                <label
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border bg-white p-2.5 pr-3 transition-colors",
                    checked ? "border-brand-ink bg-brand-soft" : "border-line hover:border-line-strong",
                    !checked && isAtLimit ? "opacity-50" : "cursor-pointer",
                  )}
                >
                  <RoomThumb photoUrl={item.photoUrl} />
                  <span className="min-w-0 flex-1">
                    <span className="block leading-snug font-extrabold wrap-anywhere">{item.name}</span>
                    <span className="block text-xs text-ink-muted wrap-anywhere">
                      {item.zone} · {CATEGORY_TEXT[item.category].name}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && isAtLimit}
                    onChange={() => toggle(item.slug)}
                    className="size-6 shrink-0 accent-brand-dark"
                  />
                </label>
              </li>
            );
          })}
        </ul>
      )}

      <div className="sticky bottom-0 z-30 -mx-4 mt-auto border-t border-line bg-cream px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
        <p className="text-sm font-bold tabular-nums" aria-live="polite">
          {isAtLimit ? CREATE_TEXT.limit : CREATE_TEXT.count(selected.length)}
        </p>
        {chosen.length > 0 ? (
          <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1.5">
            {chosen.map((item) => (
              <li key={item.slug} className="shrink-0">
                <button
                  type="button"
                  onClick={() => toggle(item.slug)}
                  aria-label={CREATE_TEXT.remove(item.name)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong bg-white px-3 text-xs font-bold"
                >
                  <span className="max-w-40 truncate">{item.name}</span>
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {error ? <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{error}</p> : null}
        <p role="status" className="mb-2 text-sm font-semibold text-brand-ink empty:hidden">{notice}</p>
        <Button variant="brand" size="touch-lg" className="mt-1 w-full" onClick={submit} disabled={isCreating}>
          {isCreating ? CREATE_TEXT.creating : CREATE_TEXT.create}
        </Button>
      </div>

      <TooManyRoomsDialog
        rooms={openRooms}
        closeRoom={closeRoom}
        onDismiss={() => setOpenRooms([])}
        onClosed={() => {
          setOpenRooms([]);
          setNotice(CREATE_TEXT.roomClosed);
        }}
      />
    </div>
  );
}

type TooManyRoomsDialogProps = { rooms: MyRoom[]; closeRoom: CloseRoom; onDismiss: () => void; onClosed: () => void };

function TooManyRoomsDialog({ rooms, closeRoom, onDismiss, onClosed }: TooManyRoomsDialogProps) {
  const [failed, setFailed] = useState(false);
  const [closing, setClosing] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const close = (token: string) => {
    setFailed(false);
    setClosing(token);
    startTransition(async () => {
      try {
        const result = await closeRoom({ token });
        // "not_found": ya no existe, así que tampoco cuenta como abierta.
        if (result.ok || result.error === "not_found") onClosed();
        else setFailed(true);
      } catch (caught) {
        unstable_rethrow(caught);
        setFailed(true);
      }
      setClosing(null);
    });
  };

  return (
    <Dialog open={rooms.length > 0} onOpenChange={(open) => !open && onDismiss()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{CREATE_TEXT.tooManyTitle}</DialogTitle>
          <DialogDescription>{CREATE_TEXT.tooManyLead}</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {rooms.map((room) => {
            const names = room.optionNames.join(", ");
            return (
              <li key={room.token} className="flex items-center gap-3 rounded-xl border border-line p-3">
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-bold wrap-anywhere">{names}</span>
                  <span className="text-xs text-ink-muted">
                    {CREATE_TEXT.people(room.participantCount)} · {CREATE_TEXT.createdAt(formatRoomTime(room.createdAt))}
                  </span>
                </span>
                <Button
                  variant="brand-outline"
                  size="touch"
                  className="px-3"
                  aria-label={CREATE_TEXT.closeRoomLabel(names)}
                  disabled={closing !== null}
                  onClick={() => close(room.token)}
                >
                  {closing === room.token ? ROOM_TEXT.closing : CREATE_TEXT.closeRoom}
                </Button>
              </li>
            );
          })}
        </ul>
        {failed ? <p role="alert" className="text-sm font-semibold text-destructive">{ROOM_TEXT.closeFailed}</p> : null}
      </DialogContent>
    </Dialog>
  );
}
