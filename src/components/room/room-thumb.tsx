import { UtensilsCrossed } from "lucide-react";
import { PhotoImage } from "@/components/photo/photo-image";

/** Miniatura del local; el nombre siempre va escrito al lado, así que no lleva texto alternativo. */
export function RoomThumb({ photoUrl }: { photoUrl: string | null }) {
  return (
    <span className="relative block size-14 shrink-0 overflow-hidden rounded-xl bg-photo-placeholder">
      {photoUrl ? (
        <PhotoImage src={photoUrl} alt="" sizes="3.5rem" className="object-cover" />
      ) : (
        <span aria-hidden="true" className="grid h-full place-items-center text-brand-ink/60">
          <UtensilsCrossed className="size-6" />
        </span>
      )}
    </span>
  );
}
