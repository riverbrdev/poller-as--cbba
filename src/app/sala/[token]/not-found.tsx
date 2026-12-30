import { DetailNotFound } from "@/components/restaurant/detail-not-found";
import { ROOM_TEXT } from "@/components/room/room-messages";

export default function RoomNotFound() {
  return <DetailNotFound title={ROOM_TEXT.notFoundTitle} lead={ROOM_TEXT.notFoundLead} />;
}
