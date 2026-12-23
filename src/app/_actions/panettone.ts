"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isChristmasSeasonNow } from "@/app/_data/christmas-season";
import { PANETTONE_VOTES_CACHE_TAG } from "@/app/_data/panettone-votes";
import { panettoneVoteSchema } from "@/app/_lib/panettone-schemas";
import type { VotePanettoneError } from "@/application/panettone/vote-panettone";
import type { PanettoneSlug } from "@/domain/panettone/choices";
import { auth } from "@/composition/auth";
import { rateLimiters, useCases } from "@/composition/container";

export type PanettoneVoteState =
  | { status: "idle" }
  | { status: "saved"; choice: PanettoneSlug }
  | { status: "error"; error: VotePanettoneError | "rate_limited" | "season_ended" | "unexpected" };

const LOGIN_URL = "/login?callbackUrl=%2Fespecial-navidad";
const ONBOARDING_URL = "/onboarding/username?callbackUrl=%2Fespecial-navidad";

/** Registra un upvote en el Especial Navidad. Sesión y username se verifican en el servidor. */
export async function votePanettoneAction(
  _state: PanettoneVoteState,
  formData: FormData,
): Promise<PanettoneVoteState> {
  const session = await auth();
  if (!session?.user.id) {
    redirect(LOGIN_URL);
  }
  if (!session.user.username) {
    redirect(ONBOARDING_URL);
  }

  const parsed = panettoneVoteSchema.safeParse({ choice: formData.get("choice") });
  if (!parsed.success) {
    return { status: "error", error: "invalid_choice" };
  }
  if (!(await isChristmasSeasonNow())) {
    return { status: "error", error: "season_ended" };
  }

  try {
    const limit = await rateLimiters.panettoneVote.limit(`user:${session.user.id}`);
    if (!limit.success) {
      return { status: "error", error: "rate_limited" };
    }

    const result = await useCases.votePanettone({
      userId: session.user.id,
      choice: parsed.data.choice,
    });
    if (!result.ok) {
      return { status: "error", error: result.error };
    }
  } catch {
    return { status: "error", error: "unexpected" };
  }

  updateTag(PANETTONE_VOTES_CACHE_TAG);
  revalidatePath("/especial-navidad");
  return { status: "saved", choice: parsed.data.choice };
}
