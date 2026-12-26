import type { Metadata } from "next";
import {
  profileMetadata,
  profileStaticParams,
  RestaurantProfile,
  type RestaurantPageProps,
} from "@/app/_components/restaurant-profile";

export function generateStaticParams() {
  return profileStaticParams("polleria");
}

export async function generateMetadata({ params }: Pick<RestaurantPageProps, "params">): Promise<Metadata> {
  return profileMetadata((await params).slug);
}

export default function RestaurantPage(props: RestaurantPageProps) {
  return <RestaurantProfile {...props} section="polleria" />;
}
