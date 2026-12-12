export type SavePhotoError = "invalid_photo" | "photo_upload_failed";

export type SavePhotoResult = { ok: true; url: string } | { ok: false; error: SavePhotoError };

/** Puerto: lo implementa infrastructure/. */
export interface PhotoStore {
  /** Comprueba que sea una imagen, le quita la ubicación y demás metadatos, y la publica (FR-023, FR-024). */
  save(file: Uint8Array): Promise<SavePhotoResult>;
  /** Borra una foto guardada con save(). Ignora las demás direcciones y nunca lanza error. */
  remove(url: string): Promise<void>;
}
