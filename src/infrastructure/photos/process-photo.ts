import sharp from "sharp";

const MAX_SIDE = 1200;
const WEBP_QUALITY = 80;
// sharp también abre SVG, GIF o TIFF: se comprueba el formato real, no el que declara el navegador.
const ACCEPTED_FORMATS = new Set<string>(["jpeg", "png", "webp"]);

/**
 * Deja la foto lista para publicar: WebP liviano, derecha y sin metadatos (FR-024).
 * sharp no copia EXIF ni GPS a la salida salvo que se le pida. `null` si el archivo no es una foto válida.
 */
export async function processPhoto(file: Uint8Array): Promise<Uint8Array | null> {
  try {
    const { format } = await sharp(file).metadata();
    if (!ACCEPTED_FORMATS.has(format)) {
      return null;
    }
    return await sharp(file)
      .autoOrient()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();
  } catch {
    return null;
  }
}
