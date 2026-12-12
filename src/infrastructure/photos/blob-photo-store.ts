import { randomUUID } from "node:crypto";
import { del, put } from "@vercel/blob";
import type { PhotoStore, SavePhotoResult } from "@/application/ports/photo-store";
import { processPhoto } from "./process-photo";

const UPLOAD_FAILED: SavePhotoResult = { ok: false, error: "photo_upload_failed" };

type BlobConfig = { token: string | undefined; hostname: string | undefined };

/** Fotos en Vercel Blob (spec 005, R11). Sin configurar, guardar falla con un aviso y el resto del panel funciona. */
export function createBlobPhotoStore({ token, hostname }: BlobConfig): PhotoStore {
  const isOwn = (url: string) => URL.canParse(url) && new URL(url).hostname === hostname;

  async function remove(url: string): Promise<void> {
    if (!token) return;
    try {
      await del(url, { token });
    } catch (error) {
      // Queda un archivo suelto que nadie ve: no vale la pena frenar al admin por eso.
      console.error("No se pudo borrar una foto", error);
    }
  }

  return {
    async save(file) {
      const photo = await processPhoto(file);
      if (!photo) {
        return { ok: false, error: "invalid_photo" };
      }
      if (!token || !hostname) {
        console.error("Faltan BLOB_READ_WRITE_TOKEN o BLOB_PUBLIC_HOSTNAME: no se pueden guardar fotos");
        return UPLOAD_FAILED;
      }
      try {
        // Nombre nuevo cada vez: así nadie sigue viendo la foto anterior desde la caché.
        const { url } = await put(`pollerias/${randomUUID()}.webp`, Buffer.from(photo), {
          access: "public",
          contentType: "image/webp",
          token,
        });
        if (!isOwn(url)) {
          // next/image solo acepta BLOB_PUBLIC_HOSTNAME: publicar otra dirección rompería la home.
          console.error("BLOB_PUBLIC_HOSTNAME no es el dominio del almacén de fotos");
          await remove(url);
          return UPLOAD_FAILED;
        }
        return { ok: true, url };
      } catch (error) {
        console.error("No se pudo guardar la foto", error);
        return UPLOAD_FAILED;
      }
    },

    async remove(url) {
      if (isOwn(url)) {
        await remove(url);
      }
    },
  };
}
