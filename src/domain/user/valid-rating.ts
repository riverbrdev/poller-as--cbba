/** Calificación válida para el rango (SPEC §5): visible y de un local activo, con o sin comentario. */
export function isValidRatingForRank(rating: {
  ratingStatus: "visible" | "hidden";
  restaurantStatus: "active" | "hidden";
}): boolean {
  return rating.ratingStatus === "visible" && rating.restaurantStatus === "active";
}
