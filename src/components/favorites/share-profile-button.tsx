"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { shareLink } from "@/components/lib/share";
import { cn } from "@/components/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { FAVORITE_TEXT } from "./messages";
import { publicProfileHref } from "./public-profile-href";

export function ShareProfileButton({ username }: { username: string }) {
  const [message, setMessage] = useState("");

  const share = async () => {
    const url = new URL(publicProfileHref(username), window.location.origin).href;
    const outcome = await shareLink(FAVORITE_TEXT.shareTitle(username), url);
    if (outcome !== "shared") setMessage(outcome === "copied" ? FAVORITE_TEXT.copied : FAVORITE_TEXT.copyFailed);
  };

  return (
    <>
      <button type="button" onClick={share} className={cn(buttonVariants({ variant: "brand-outline", size: "touch" }), "px-3")}>
        <Share2 aria-hidden="true" />
        {FAVORITE_TEXT.share}
      </button>
      <p role="status" className="w-full text-xs font-semibold text-brand-ink empty:hidden">{message}</p>
    </>
  );
}
