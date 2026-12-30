import Link from "next/link";
import { MapPin, SquarePen } from "lucide-react";
import { ROOM_TEXT } from "./room-messages";
import type { RoomOption } from "./types";

const LINK_CLASS =
  "inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-bold text-brand-ink underline-offset-4 hover:underline";

/** Cuántos marcaron el local y quiénes: es el resultado parcial, visible siempre. */
export function OptionTally({ voters, total }: { voters: string[]; total: number }) {
  return (
    <span className="mt-2 block">
      <span className="flex items-center gap-3">
        <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-line">
          <span
            className="block h-full origin-left rounded-full bg-brand transition-transform duration-500 motion-reduce:transition-none"
            style={{ transform: `scaleX(${total ? voters.length / total : 0})` }}
          />
        </span>
        <span className="text-xs font-bold tabular-nums">{ROOM_TEXT.votes(voters.length)}</span>
      </span>
      {/* Con spans: esto vive dentro de un <label>, donde no cabe un <ul>. */}
      {voters.length > 0 ? (
        <span role="list" className="mt-2 flex flex-wrap gap-1.5">
          {voters.map((voter) => (
            <span
              key={voter}
              role="listitem"
              className="max-w-full rounded-full border border-line bg-cream px-2 py-0.5 text-xs text-ink-muted wrap-anywhere"
            >
              {voter}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

export function OptionLinks({ option }: { option: RoomOption }) {
  return (
    <div className="flex flex-wrap gap-x-5">
      {option.mapsUrl ? (
        <a href={option.mapsUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASS} aria-label={`${ROOM_TEXT.map}: ${option.name}`}>
          <MapPin aria-hidden="true" className="size-4" />
          {ROOM_TEXT.map}
        </a>
      ) : null}
      <Link href={`/calificar/${option.slug}`} prefetch={false} className={LINK_CLASS} aria-label={`${ROOM_TEXT.rate} ${option.name}`}>
        <SquarePen aria-hidden="true" className="size-4" />
        {ROOM_TEXT.rate}
      </Link>
    </div>
  );
}
