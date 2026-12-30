import Link from "next/link";
import { cn } from "@/components/lib/utils";
import { NEW_ROOM_HREF } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import { CREATE_TEXT } from "./create-messages";
import { MyRoomsList } from "./my-rooms-list";
import type { MyRoom } from "./types";

/** Salas propias dentro de Mi perfil (FR-016). */
export function MyRoomsSection({ rooms }: { rooms: MyRoom[] }) {
  return (
    <section aria-labelledby="my-rooms-title" className="mt-8">
      <div className="flex items-center justify-between gap-3">
        <h2 id="my-rooms-title" className="text-xl font-extrabold tracking-tight">{CREATE_TEXT.roomsTitle}</h2>
        <Link href={NEW_ROOM_HREF} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "px-3")}>
          {CREATE_TEXT.create}
        </Link>
      </div>
      <div className="mt-3">
        {rooms.length > 0 ? (
          <MyRoomsList rooms={rooms} />
        ) : (
          <p className="rounded-2xl border border-line bg-white p-5 text-sm text-ink-muted">
            {CREATE_TEXT.emptyTitle}. {CREATE_TEXT.emptyLead}
          </p>
        )}
      </div>
    </section>
  );
}
