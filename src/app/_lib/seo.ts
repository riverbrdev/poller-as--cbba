import type { Metadata } from "next";
import { CATEGORY_TEXT } from "@/components/navigation/category-messages";
import { MAP_HREF, rankingHref, ROULETTE_HREF } from "@/components/navigation/routes";
import type { FoodCategory } from "@/domain/restaurant/category";

/** Un único origen canónico, también al compilar previews o ejecutar en local. */
export const SITE_ORIGIN = "https://www.comideli.com.bo";
export const SHARE_IMAGE_ALT = "ComiDeli: dónde comer en Cochabamba, según la gente";

/** Título, descripción y vista previa al compartir de una página pública. */
function pageMetadata(
  title: string,
  description: string,
  path: string,
  image = { url: "/opengraph-image", alt: SHARE_IMAGE_ALT },
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title, description, url: path,
      type: "website", locale: "es_BO", siteName: "ComiDeli",
      images: [{ ...image, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export const HOME_TITLE = "ComiDeli | Dónde comer en Cochabamba";
export const HOME_DESCRIPTION = "Mira dónde comer en Cochabamba según la gente. Compara calificaciones, lee opiniones y califica los locales que ya probaste.";
export const HOME_METADATA = pageMetadata(HOME_TITLE, HOME_DESCRIPTION, "/");

export function rankingShareAlt(category: FoodCategory): string {
  return `ComiDeli: ranking de ${CATEGORY_TEXT[category].many} de Cochabamba`;
}

export function rankingMetadata(category: FoodCategory): Metadata {
  const { food, one, many } = CATEGORY_TEXT[category];
  return pageMetadata(
    category === "chicken" ? "Ranking de pollerías de Cochabamba | ComiDeli" : `Ranking de ${many} de Cochabamba | ComiDeli`,
    `Busca tu ${one} por nombre, zona o dirección y mira su puesto en el ranking de ${food} de ComiDeli, calificado por la gente de Cochabamba.`,
    rankingHref(category),
    { url: `${rankingHref(category)}/opengraph-image`, alt: rankingShareAlt(category) },
  );
}

export const ROULETTE_METADATA = pageMetadata(
  "No sé qué comer: gira la ruleta | ComiDeli",
  "Gira la ruleta de ComiDeli y te sugiere dónde comer en Cochabamba.",
  ROULETTE_HREF,
);

export const MAP_METADATA = pageMetadata(
  "Mapa de dónde comer en Cochabamba | ComiDeli",
  "Mira en el mapa las pollerías, hamburgueserías y pizzerías de Cochabamba, con su nota, y encuentra las que tienes cerca.",
  MAP_HREF,
);
