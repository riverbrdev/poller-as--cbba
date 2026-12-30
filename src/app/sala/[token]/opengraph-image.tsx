import { renderShareImage, SHARE_IMAGE_SIZE } from "@/app/_lib/share-image";
import { ROOM_TEXT } from "@/components/room/room-messages";

export const alt = ROOM_TEXT.shareTitle;
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderShareImage("¿Dónde comemos", "hoy? Vota aquí.");
}
