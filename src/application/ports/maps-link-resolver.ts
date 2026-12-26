/** Puerto: lo implementa infrastructure/. */
export interface MapsLinkResolver {
  /**
   * A dónde redirige el enlace corto con ese código (el texto de la cabecera `Location`), sin seguirlo.
   * null si no redirige. Lanza si no hubo respuesta.
   */
  resolve(code: string): Promise<string | null>;
}
