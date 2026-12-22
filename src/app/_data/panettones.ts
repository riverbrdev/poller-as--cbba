import type { PanettoneCardData } from "@/components/christmas/panettone-card";

/**
 * Panetones del Especial Navidad: solo las versiones con chispas o trocitos de chocolate. Datos fijos mientras no exista la votación (sin base de datos).
 * Las fotos están en public/panetones/<slug>.webp, igual que las pollerías en public/pollerias/.
 * El sabor de cada uno sale de lo que dice su empaque.
 */
export const CHRISTMAS_PANETTONES: readonly PanettoneCardData[] = [
  { slug: "donofrio", name: "Chocotón D'Onofrio", flavor: "Con gotas de chocolate", photoUrl: "/panetones/donofrio.webp" },
  { slug: "arcor", name: "Arcor", flavor: "Con trocitos sabor a chocolate", photoUrl: "/panetones/arcor.webp" },
  { slug: "pil", name: "Panetón PIL", flavor: "Con chispas sabor a chocolate", photoUrl: "/panetones/pil.webp" },
  { slug: "hipermaxi", name: "Hipermaxi", flavor: "Con chips de chocolate", photoUrl: "/panetones/hipermaxi.webp" },
  { slug: "la-suprema", name: "La Suprema", flavor: "Masa de chocolate con chocochips", photoUrl: "/panetones/la-suprema.webp" },
];
