import { SHARE_IMAGE_ALT } from "@/app/_lib/seo";
import { renderShareImage, SHARE_IMAGE_SIZE } from "@/app/_lib/share-image";

export const alt = SHARE_IMAGE_ALT;
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

/** Imagen para compartir la página principal y perfiles sin foto. */
export default function OpenGraphImage() {
  return renderShareImage("Dónde comer", "en Cochabamba.");
}
