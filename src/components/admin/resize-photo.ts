import { isUploadablePhoto } from "@/domain/restaurant/photo";

const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.85;

/**
 * Achica la foto en el navegador para gastar menos datos y entrar en el límite de envío (spec 005, R12).
 * El navegador ya aplica la orientación con que se tomó. `null` si no se puede abrir como imagen.
 */
export async function resizePhoto(file: File): Promise<File | null> {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      return null;
    }
    // JPEG no tiene transparencia: sin fondo, un logo PNG saldría sobre negro.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    return blob && isUploadablePhoto(blob) ? new File([blob], "foto.jpg", { type: blob.type }) : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(source);
  }
}
