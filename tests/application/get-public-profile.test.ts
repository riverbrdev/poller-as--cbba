import { describe, expect, it, vi } from "vitest";
import type { PersonalReviewRow } from "@/application/ports/review-repository";
import type { UserRecord } from "@/application/ports/user-repository";
import { createGetPublicProfile } from "@/application/user/get-public-profile";
import { parseAdminAllowlist } from "@/domain/user/admin";
import { createFakeFavoriteRepository, createFakeUserRepository } from "./fakes";

const owner: UserRecord = {
  id: "secret-user-id",
  username: "berni",
  googleId: "secret-google-id",
  passwordHash: null,
  name: "Nombre Secreto",
  email: "secreto@example.com",
  avatarUrl: "https://example.com/secret-avatar.png",
  role: "user",
};

const review: PersonalReviewRow = {
  id: "secret-review-id",
  restaurantName: "Secreto",
  restaurantSlug: "secreto",
  restaurantPhotoUrl: null,
  restaurantCategory: "chicken",
  restaurantStatus: "active",
  ratingStatus: "visible",
  scores: { flavor: 8, portion: 8, service: 8, place: 8 },
  comment: "comentario secreto",
  createdAt: new Date("2026-01-01T00:00:00Z"),
};

async function setup(options: { user?: Partial<UserRecord>; isPublic?: boolean; admins?: string } = {}) {
  const user = { ...owner, ...options.user };
  const favorites = createFakeFavoriteRepository(
    [{ restaurantId: "r1", slug: "r1", name: "R1", zone: "Centro", category: "chicken", photoUrl: null, scores: review.scores }],
    { [user.id]: options.isPublic ?? true },
  );
  await favorites.addIfRestaurantActive(user.id, "r1");
  const listActive = vi.spyOn(favorites, "listActive");
  const getPublicProfile = createGetPublicProfile({
    users: createFakeUserRepository([user]),
    reviews: {
      listByAuthor: async () => [
        review,
        { ...review, id: "hidden-rating", ratingStatus: "hidden" },
        { ...review, id: "hidden-restaurant", restaurantStatus: "hidden" },
      ],
    },
    favorites,
    visibility: favorites,
    adminEmails: parseAdminAllowlist(options.admins),
  });
  return { getPublicProfile, listActive };
}

describe("getPublicProfile", () => {
  it("devuelve solo datos públicos, buscando sin distinguir mayúsculas", async () => {
    const { getPublicProfile } = await setup();
    const profile = await getPublicProfile("BeRnI");
    // toStrictEqual: cualquier campo de más (id, email, name, avatar, historial o mi nota) rompe el test.
    expect(profile).toStrictEqual({
      username: "berni",
      badges: ["beginner"],
      validRatingCount: 1,
      rank: { id: "beginner", nextRankId: "explorer", remaining: 4, progressPercent: 20 },
      favoritesPublic: true,
      favorites: [{ restaurantId: "r1", slug: "r1", name: "R1", zone: "Centro", category: "chicken", photoUrl: null }],
    });
    expect(JSON.stringify(profile)).not.toMatch(/secret|scores|myScore/i);
  });

  it("con favoritos privados no los consulta ni los devuelve", async () => {
    const { getPublicProfile, listActive } = await setup({ isPublic: false });
    const profile = await getPublicProfile("berni");
    expect(profile?.favoritesPublic).toBe(false);
    expect(profile).not.toHaveProperty("favorites");
    expect(listActive).not.toHaveBeenCalled();
  });

  it.each(["nadie", "a", "con espacios", "' or 1=1"])("devuelve null para %s", async (username) => {
    expect(await (await setup()).getPublicProfile(username)).toBeNull();
  });

  it("da la insignia de admin solo si el correo sigue autorizado y la cuenta es de Google", async () => {
    const badgesFor = async (user: Partial<UserRecord>, admins: string) =>
      (await (await setup({ user, admins })).getPublicProfile("berni"))?.badges;

    expect(await badgesFor({ role: "admin" }, owner.email)).toEqual(["admin"]);
    expect(await badgesFor({ role: "admin" }, "otro@example.com")).toEqual(["beginner"]);
    expect(await badgesFor({ role: "user" }, owner.email)).toEqual(["beginner"]);
    expect(await badgesFor({ role: "admin", googleId: null, passwordHash: "h" }, owner.email)).toEqual(["beginner"]);
  });
});
