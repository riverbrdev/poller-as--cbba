export type ShareOutcome = "shared" | "copied" | "failed";

/** Usa el menú de compartir del sistema si existe; si no, copia el enlace. Solo en el navegador. */
export async function shareLink(title: string, url: string): Promise<ShareOutcome> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch (error) {
      // La persona cerró el menú de compartir: no es un error.
      if (error instanceof DOMException && error.name === "AbortError") return "shared";
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
