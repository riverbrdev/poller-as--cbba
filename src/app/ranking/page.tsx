import { rankingMetadata } from "@/app/_lib/seo";
import { RankingView, type RankingPageProps } from "@/app/ranking/_components/ranking-view";

export const metadata = rankingMetadata("chicken");

export default function RankingPage({ searchParams }: RankingPageProps) {
  return <RankingView category="chicken" searchParams={searchParams} />;
}
