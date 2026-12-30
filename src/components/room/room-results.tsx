import Link from "next/link";
import { Trophy } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { NEW_ROOM_HREF } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import { OptionLinks, OptionTally } from "./room-option-parts";
import { ROOM_TEXT } from "./room-messages";
import { RoomThumb } from "./room-thumb";
import type { RoomOption, RoomSnapshot } from "./types";

/** Sala cerrada: ganador (o empate, o nadie) y cómo quedó cada local. */
export function RoomResults({ snapshot }: { snapshot: RoomSnapshot }) {
  const winners = snapshot.options.filter((option) => snapshot.winners.includes(option.slug));
  const others = snapshot.options
    .filter((option) => !snapshot.winners.includes(option.slug))
    .sort((a, b) => b.voters.length - a.voters.length);
  const heading = winners.length === 0 ? ROOM_TEXT.noWinner : winners.length === 1 ? ROOM_TEXT.winner : ROOM_TEXT.tie;

  return (
    <div className="mt-5 space-y-6">
      <section aria-labelledby="room-result" className="rounded-3xl border border-brand/25 bg-brand-soft p-4 sm:p-5">
        <h2 id="room-result" className="flex items-center gap-2 text-xl font-black tracking-tight text-brand-ink">
          {winners.length > 0 ? <Trophy aria-hidden="true" className="size-5" /> : null}
          {heading}
        </h2>
        {winners.length === 0 ? (
          <p className="mt-1 text-sm text-ink-muted">{ROOM_TEXT.noWinnerLead}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {winners.map((option) => (
              <ResultItem key={option.slug} option={option} total={snapshot.participantCount} />
            ))}
          </ul>
        )}
      </section>

      {others.length > 0 ? (
        <section aria-labelledby="room-others">
          <h2 id="room-others" className="text-lg font-extrabold tracking-tight">{ROOM_TEXT.results}</h2>
          <ul className="mt-3 space-y-3">
            {others.map((option) => (
              <ResultItem key={option.slug} option={option} total={snapshot.participantCount} />
            ))}
          </ul>
        </section>
      ) : null}

      <Link href={NEW_ROOM_HREF} className={cn(buttonVariants({ variant: winners.length ? "brand-outline" : "brand", size: "touch-lg" }), "w-full")}>
        {ROOM_TEXT.newRoom}
      </Link>
    </div>
  );
}

function ResultItem({ option, total }: { option: RoomOption; total: number }) {
  return (
    <li className="rounded-2xl border border-line bg-white p-3 shadow-soft">
      <div className="flex items-center gap-3">
        <RoomThumb photoUrl={option.photoUrl} />
        <div className="min-w-0">
          <h3 className="leading-snug font-extrabold wrap-anywhere">{option.name}</h3>
          <p className="text-xs text-ink-muted wrap-anywhere">{option.available ? option.zone : ROOM_TEXT.unavailable}</p>
        </div>
      </div>
      <OptionTally voters={option.voters} total={total} />
      {option.available ? <OptionLinks option={option} /> : null}
    </li>
  );
}
