/** Búsqueda en Google Maps para comprobar que una pollería existe. Es un enlace normal: no usa clave ni tiene costo. */
export function mapsSearchUrl(name: string, address: string): string {
  const query = new URLSearchParams({ api: "1", query: `${name}, ${address}, Cochabamba` });
  return `https://www.google.com/maps/search/?${query}`;
}
