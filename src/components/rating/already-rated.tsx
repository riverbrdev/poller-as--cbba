import type { FoodCategory } from "@/domain/restaurant/category";
import { alreadyRatedTitle } from "./messages";
import { BrandArt } from "@/components/brand/brand-logo";
import { overallScore, scoreLabel, type RatingScores } from "@/domain/rating/criteria";
import { RatedScores } from "./rated-scores";
import { AfterVoteLinks } from "./after-vote-links";
import { RatingLayout, type RatingHeroSlots } from "./rating-layout";
import { ScoreRing } from "./score-ring";

type AlreadyRatedProps = {
  slug: string;
  category: FoodCategory;
  restaurantName: string;
  hero: RatingHeroSlots;
  scores: RatingScores;
  comment: string | null;
  showRaffleLink?: boolean;
};

/** Quien ya votó ve sus notas en solo lectura: los votos son definitivos (SPEC regla 1). */
export function AlreadyRated({ slug, category, restaurantName, hero, scores, comment, showRaffleLink = false }: AlreadyRatedProps) {
  const overall = overallScore(scores) ?? 0;

  return (
    <RatingLayout hero={hero}>
      <div className="flex flex-col items-center text-center">
        {/* Copa-tenedor de ComiDeli: el voto ya cuenta para el ranking. */}
        <BrandArt art="trophy" sizes="64px" className="h-16 w-auto" />
        <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">{alreadyRatedTitle(category)}</h2>
        <p className="mt-2 text-sm text-ink-muted">Así calificaste {restaurantName}:</p>
        <div className="mt-6 flex items-center gap-4">
          <ScoreRing value={overall} />
          <p className="text-left text-lg font-extrabold text-brand-ink">{scoreLabel(Math.round(overall))}</p>
        </div>
      </div>

      <div className="mt-6">
        <RatedScores scores={scores} category={category} />
      </div>

      {comment ? (
        <blockquote className="mt-4 rounded-xl bg-surface-soft px-4 py-3 text-sm italic text-ink">“{comment}”</blockquote>
      ) : null}

      <p className="mt-6 text-center text-xs text-ink-muted">Las calificaciones son definitivas y no se pueden cambiar.</p>
      <AfterVoteLinks category={category} slug={slug} showRaffleLink={showRaffleLink} />
    </RatingLayout>
  );
}
