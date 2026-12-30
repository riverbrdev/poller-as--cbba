"use client";

import { useState } from "react";
import Image from "next/image";
import { Award } from "lucide-react";
import type { GastronomicRankId } from "@/domain/user/gastronomic-rank";

type BadgeId = GastronomicRankId | "influencer" | "admin";

// Cada desplazamiento se expresa como porcentaje del eje correspondiente de la ventana.
const CROPS: Record<BadgeId, { left: string; top: string; width: string; aspectRatio: string }> = {
  beginner: { left: "-39.7%", top: "-50%", width: "451.8%", aspectRatio: "340 / 320" },
  explorer: { left: "-174.4%", top: "-50%", width: "451.8%", aspectRatio: "340 / 320" },
  foodie: { left: "-310.3%", top: "-50%", width: "451.8%", aspectRatio: "340 / 320" },
  critic: { left: "-39.4%", top: "-168.7%", width: "451.8%", aspectRatio: "340 / 335" },
  legend: { left: "-174.4%", top: "-168.7%", width: "451.8%", aspectRatio: "340 / 335" },
  influencer: { left: "-310.6%", top: "-168.7%", width: "451.8%", aspectRatio: "340 / 335" },
  admin: { left: "-66.4%", top: "-18.7%", width: "232.7%", aspectRatio: "660 / 670" },
};

/** Insignia decorativa: el nombre visible acompaña siempre a la imagen. */
export function RankBadge({ rank, size = "default" }: { rank: BadgeId; size?: "default" | "compact" }) {
  const [failed, setFailed] = useState(false);
  const crop = CROPS[rank];
  return (
    <span aria-hidden="true" className={size === "compact" ? "relative block w-[1.125rem] shrink-0 overflow-hidden rounded-sm bg-brand-soft" : "relative block w-24 shrink-0 overflow-hidden rounded-xl bg-brand-soft sm:w-28"} style={{ aspectRatio: crop.aspectRatio }}>
      {failed ? (
        <span className="absolute inset-0 grid place-items-center text-brand-ink"><Award className={size === "compact" ? "size-3" : "size-12"} /></span>
      ) : (
        <Image src={rank === "admin" ? "/brand/admin-rank.png" : "/brand/ranks.png"} alt="" width={1536} height={1024}
          sizes={size === "compact" ? (rank === "admin" ? "2.62rem" : "5.09rem") : (rank === "admin" ? "(min-width: 640px) 17rem, 14rem" : "(min-width: 640px) 32rem, 28rem")} onError={() => setFailed(true)}
          className="absolute h-auto max-w-none" style={{ left: crop.left, top: crop.top, width: crop.width }} />
      )}
    </span>
  );
}
