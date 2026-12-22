import type { PanettoneCardData } from "@/components/christmas/panettone-card";

/**
 * Panetones del Especial Navidad. Datos fijos mientras no exista la votación (sin base de datos).
 * Las fotos están en public/panetones/<slug>.webp, igual que las pollerías en public/pollerias/.
 * El sabor de cada uno sale de lo que dice su empaque.
 */
export const CHRISTMAS_PANETTONES: readonly PanettoneCardData[] = [
  { slug: "donofrio", name: "D'Onofrio", flavor: "Con pasas y frutas confitadas", photoUrl: "/panetones/donofrio.webp" },
  { slug: "arcor", name: "Arcor", flavor: "Con frutas confitadas", photoUrl: "/panetones/arcor.webp" },
  { slug: "pil", name: "Panetón PIL", flavor: "Con chispas sabor a chocolate", photoUrl: "/panetones/pil.webp" },
  { slug: "hipermaxi", name: "Hipermaxi", flavor: "Con frutas, pasas y almendras", photoUrl: "/panetones/hipermaxi.webp" },
];
