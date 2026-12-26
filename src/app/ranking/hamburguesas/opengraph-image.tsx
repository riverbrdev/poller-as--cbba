import { rankingShareAlt } from "@/app/_lib/seo";
import { renderShareImage, SHARE_IMAGE_SIZE } from "@/app/_lib/share-image";

export const alt = rankingShareAlt("burger");
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderShareImage("Hamburguesas", "en Cochabamba.");
}
