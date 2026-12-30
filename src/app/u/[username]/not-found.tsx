import { PUBLIC_PROFILE_TEXT } from "@/components/favorites/messages";
import { DetailNotFound } from "@/components/restaurant/detail-not-found";

export default function PublicProfileNotFound() {
  return <DetailNotFound title={PUBLIC_PROFILE_TEXT.notFoundTitle} lead={PUBLIC_PROFILE_TEXT.notFoundLead} />;
}
