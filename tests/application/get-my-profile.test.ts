import { describe, expect, it, vi } from "vitest";
import type { UserRecord } from "@/application/ports/user-repository";
import { createGetMyProfile } from "@/application/user/get-my-profile";
import { createFakeFavoriteRepository, createFakeUserRepository } from "./fakes";

const googleUser: UserRecord = {
  id: "u-google",
  username: "berni",
  googleId: "google-123",
  passwordHash: null,
  name: "Bernardo Ríos",
  email: "berni@example.com",
  avatarUrl: "https://lh3.googleusercontent.com/a/foto",
  role: "user",
};

const passwordUser: UserRecord = {
  id: "u-password",
  username: "pollero",
  googleId: null,
  passwordHash: "hashed:secreto123",
  name: "pollero",
  email: "pollero@example.com",
  avatarUrl: null,
  role: "user",
};

describe("getMyProfile", () => {
  const users = createFakeUserRepository([googleUser, passwordUser]);
  const visibility = createFakeFavoriteRepository([], { "u-google": true, "u-password": false });
  const getMyProfile = createGetMyProfile({ users, visibility, reviews: { listByAuthor: async () => [] } });

  it("devuelve los datos visibles de una cuenta de Google", async () => {
    expect(await getMyProfile("u-google")).toEqual({
      name: "Bernardo Ríos",
      username: "berni",
      email: "berni@example.com",
      avatarUrl: "https://lh3.googleusercontent.com/a/foto",
      signInMethod: "google",
      validRatingCount: 0,
      rank: { id: "beginner", nextRankId: "explorer", remaining: 5, progressPercent: 0 },
      reviews: [],
      favoritesPublic: true,
    });
  });

  it("marca como 'password' una cuenta de correo y contraseña", async () => {
    expect((await getMyProfile("u-password"))?.signInMethod).toBe("password");
  });

  it("no expone el hash de la contraseña ni el id de Google", async () => {
    const profile = await getMyProfile("u-password");
    expect(profile).not.toHaveProperty("passwordHash");
    expect(profile).not.toHaveProperty("googleId");
    expect(profile).not.toHaveProperty("id");
  });

  it("pide solo el historial del usuario y conserva los comentarios opcionales", async () => {
    const createdAt = new Date("2026-01-01T12:00:00.000Z");
    const scores = { flavor: 10, portion: 9, service: 8, place: 6 };
    const common = { restaurantSlug: "polleria", restaurantPhotoUrl: null, restaurantCategory: "chicken" as const, restaurantStatus: "active" as const, ratingStatus: "visible" as const, scores, createdAt };
    const listByAuthor = vi.fn().mockResolvedValue([
      { ...common, id: "r1", restaurantName: "Pollería A", comment: "Muy crocante" },
      { ...common, id: "r2", restaurantName: "Pollería B", comment: null },
    ]);
    const getProfileWithReviews = createGetMyProfile({ users, visibility, reviews: { listByAuthor } });

    expect((await getProfileWithReviews(googleUser.id))?.reviews).toEqual([
      { id: "r1", restaurantName: "Pollería A", restaurantSlug: "polleria", restaurantPhotoUrl: null, restaurantCategory: "chicken", restaurantStatus: "active", ratingStatus: "visible", overall: 8.3, comment: "Muy crocante", createdAt: createdAt.toISOString() },
      { id: "r2", restaurantName: "Pollería B", restaurantSlug: "polleria", restaurantPhotoUrl: null, restaurantCategory: "chicken", restaurantStatus: "active", ratingStatus: "visible", overall: 8.3, comment: null, createdAt: createdAt.toISOString() },
    ]);
    expect(listByAuthor).toHaveBeenCalledExactlyOnceWith(googleUser.id);
  });

  it("cuenta solo votos visibles de locales activos y conserva el historial privado", async () => {
    const base = {
      restaurantName: "Local", restaurantSlug: "local", restaurantPhotoUrl: null,
      restaurantCategory: "chicken" as const, restaurantStatus: "active" as const,
      ratingStatus: "visible" as const, scores: { flavor: 8, portion: 8, service: 8, place: 8 },
      comment: null, createdAt: new Date("2026-01-01T00:00:00Z"),
    };
    const listByAuthor = vi.fn().mockResolvedValue([
      { ...base, id: "with-comment", comment: "Bueno" },
      { ...base, id: "without-comment" },
      { ...base, id: "hidden-comment", comment: null },
      { ...base, id: "hidden-rating", ratingStatus: "hidden" },
      { ...base, id: "hidden-restaurant", restaurantStatus: "hidden" },
    ]);
    const profile = await createGetMyProfile({ users, visibility, reviews: { listByAuthor } })(googleUser.id);
    expect(listByAuthor).toHaveBeenCalledExactlyOnceWith(googleUser.id);
    expect(profile?.validRatingCount).toBe(3);
    expect(profile?.rank).toEqual({ id: "beginner", nextRankId: "explorer", remaining: 2, progressPercent: 60 });
    expect(profile?.reviews.map((review) => review.id)).toEqual([
      "with-comment", "without-comment", "hidden-comment", "hidden-rating", "hidden-restaurant",
    ]);
    expect(profile?.reviews[2]?.comment).toBeNull();
  });

  it("expone si los favoritos son privados", async () => {
    expect((await getMyProfile("u-password"))?.favoritesPublic).toBe(false);
  });

  it("devuelve null y no consulta reseñas si la cuenta no existe", async () => {
    const listByAuthor = vi.fn();
    const getProfileWithReviews = createGetMyProfile({ users, visibility, reviews: { listByAuthor } });

    expect(await getProfileWithReviews("no-existe")).toBeNull();
    expect(listByAuthor).not.toHaveBeenCalled();
  });
});
