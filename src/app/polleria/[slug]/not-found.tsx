import { DetailNotFound } from "@/components/restaurant/detail-not-found";
import { DETAIL_TEXT } from "@/components/restaurant/messages";

export default function RestaurantDetailNotFound() {
  return <DetailNotFound title={DETAIL_TEXT.notFoundTitle} lead={DETAIL_TEXT.notFoundLead} />;
}
