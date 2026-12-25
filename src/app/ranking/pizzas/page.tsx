import { rankingMetadata } from "@/app/_lib/seo";
import { RankingView, type RankingPageProps } from "@/app/ranking/_components/ranking-view";

export const metadata = rankingMetadata("pizza");

export default function RankingPage({ searchParams }: RankingPageProps) {
  return <RankingView category="pizza" searchParams={searchParams} />;
}
