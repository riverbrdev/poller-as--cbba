import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { roomHref } from "@/components/navigation/routes";
import { CREATE_TEXT } from "./create-messages";
import { formatRoomTime } from "./room-messages";
import type { MyRoom } from "./types";

export function MyRoomsList({ rooms }: { rooms: MyRoom[] }) {
  return (
    <ul className="space-y-3">
      {rooms.map((room) => (
        <li key={room.token}>
          <Link
            href={roomHref(room.token)}
            prefetch={false}
            className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft transition hover:-translate-y-px hover:border-line-strong motion-reduce:transform-none"
          >
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 font-extrabold wrap-anywhere">{room.optionNames.join(", ")}</span>
              <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-bold",
                    room.status === "open" ? "bg-brand-soft text-brand-ink" : "bg-surface-soft text-ink-muted",
                  )}
                >
                  {room.status === "open" ? CREATE_TEXT.open : CREATE_TEXT.closed}
                </span>
                <span>{CREATE_TEXT.people(room.participantCount)}</span>
                <span>{CREATE_TEXT.createdAt(formatRoomTime(room.createdAt))}</span>
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
