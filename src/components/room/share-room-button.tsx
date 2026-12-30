"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { shareLink } from "@/components/lib/share";
import { Button } from "@/components/ui/button";
import { ROOM_TEXT } from "./room-messages";

export function ShareRoomButton({ primary }: { primary: boolean }) {
  const [message, setMessage] = useState("");

  const share = async () => {
    const outcome = await shareLink(ROOM_TEXT.shareTitle, window.location.href.split("#")[0] ?? "");
    if (outcome !== "shared") setMessage(outcome === "copied" ? ROOM_TEXT.copied : ROOM_TEXT.copyFailed);
  };

  return (
    <div>
      <Button variant={primary ? "brand" : "brand-outline"} size="touch-lg" className="w-full" onClick={share}>
        <Share2 aria-hidden="true" />
        {ROOM_TEXT.share}
      </Button>
      <p role="status" className="mt-2 text-center text-sm font-semibold text-brand-ink empty:hidden">{message}</p>
    </div>
  );
}
