import { DetailNotFound } from "@/components/restaurant/detail-not-found";
import { DETAIL_TEXT } from "@/components/restaurant/messages";

export default function LocalNotFound() {
  return <DetailNotFound title={DETAIL_TEXT.localNotFoundTitle} lead={DETAIL_TEXT.notFoundLead} />;
}
