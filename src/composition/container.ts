import { createCloseRoom } from "@/application/room/close-room";
import { createCreateRoom } from "@/application/room/create-room";
import { createGetRoom } from "@/application/room/get-room";
import { createListMyRooms } from "@/application/room/list-my-rooms";
import { createPurgeRooms } from "@/application/room/purge-rooms";
import { createVoteRoom } from "@/application/room/vote-room";
import { createDrizzleRoomRepository } from "@/infrastructure/db/room-repository";
import { roomSecrets } from "@/infrastructure/random/room-secrets";
import { createGetPanettoneVoting } from "@/application/panettone/get-panettone-voting";
import { createVotePanettone } from "@/application/panettone/vote-panettone";
import { createGetVersus, createVoteVersus } from "@/application/versus/versus";
import { createDrizzleVersusRepository } from "@/infrastructure/db/versus-repository";
import { createJoinRaffle } from "@/application/raffle/join-raffle";
import { createGetMyRaffleStatus } from "@/application/raffle/get-my-raffle-status";
import { createListRaffleEntries } from "@/application/raffle/list-raffle-entries";
import { createDrawRaffleWinners } from "@/application/raffle/draw-raffle-winners";
import { createDrawReplacementWinner } from "@/application/raffle/draw-replacement-winner";
import { createMarkRaffleWinnerClaimed } from "@/application/raffle/mark-raffle-winner-claimed";
import { createListRaffleWinners } from "@/application/raffle/list-raffle-winners";
import { createDrizzleRaffleRepository } from "@/infrastructure/db/raffle-repository";
import { secureRandomInt } from "@/infrastructure/random/secure-random";
// Raíz de composición: une los casos de uso de application/ con sus implementaciones de infrastructure/.
// app/ y components/ nunca importan de aquí los detalles de infraestructura, solo los casos de uso.
import { createAuthenticateWithPassword } from "@/application/user/authenticate-with-password";
import { createCheckUsernameAvailability } from "@/application/user/check-username-availability";
import { createChooseUsername } from "@/application/user/choose-username";
import { createGetMyRating } from "@/application/rating/get-my-rating";
import { createGetViewerReviewState } from "@/application/rating/get-viewer-review-state";
import { createListRestaurantReviews } from "@/application/rating/list-restaurant-reviews";
import { createSetReviewHelpful } from "@/application/rating/set-review-helpful";
import { createRateRestaurant } from "@/application/rating/rate-restaurant";
import { createGetRestaurantBySlug } from "@/application/restaurant/get-restaurant-by-slug";
import { createGetRestaurantDetail } from "@/application/restaurant/get-restaurant-detail";
import { createListActiveRestaurants } from "@/application/restaurant/list-active-restaurants";
import { createListCatalogRestaurants } from "@/application/restaurant/list-catalog-restaurants";
import { createListAvailableCategories } from "@/application/restaurant/list-available-categories";
import { createListRouletteRestaurants } from "@/application/restaurant/list-roulette-restaurants";
import { createListMapRestaurants } from "@/application/restaurant/list-map-restaurants";
import { createGetMyProfile } from "@/application/user/get-my-profile";
import { createGetPublicProfile } from "@/application/user/get-public-profile";
import { createSetFavorite } from "@/application/favorite/set-favorite";
import { createListMyFavorites } from "@/application/favorite/list-my-favorites";
import { createSetFavoritesVisibility } from "@/application/favorite/set-favorites-visibility";
import { createDrizzleFavoriteRepository } from "@/infrastructure/db/favorite-repository";
import { createGetUserById } from "@/application/user/get-user-by-id";
import { createRegisterWithPassword } from "@/application/user/register-with-password";
import { createSignInWithGoogle } from "@/application/user/sign-in-with-google";
import { createGetAdminAccess } from "@/application/admin/get-admin-access";
import { createPostSignInDestination } from "@/application/admin/post-sign-in-destination";
import { createListRestaurantLocations } from "@/application/admin/list-restaurant-locations";
import { createResolveLocationInput } from "@/application/admin/resolve-location-input";
import { createSetRestaurantLocation } from "@/application/admin/set-restaurant-location";
import { createGoogleShortLinkResolver } from "@/infrastructure/maps/google-short-link";
import { parseAdminAllowlist } from "@/domain/user/admin";
import { bcryptPasswordHasher } from "@/infrastructure/auth/bcrypt-password-hasher";
import { createDb } from "@/infrastructure/db/client";
import { createDrizzleHelpfulVoteRepository } from "@/infrastructure/db/helpful-vote-repository";
import { createDrizzlePanettoneVoteRepository } from "@/infrastructure/db/panettone-vote-repository";
import { createDrizzleRatingRepository } from "@/infrastructure/db/rating-repository";
import { createDrizzleRestaurantLocationRepository } from "@/infrastructure/db/restaurant-location-repository";
import { createDrizzleRestaurantRepository } from "@/infrastructure/db/restaurant-repository";
import { createDrizzleReviewRepository } from "@/infrastructure/db/review-repository";
import { createDrizzleUserRepository } from "@/infrastructure/db/user-repository";
import { createDrizzleFriendshipRepository } from "@/infrastructure/db/friendship-repository";
import { createFriendshipUseCases } from "@/application/friendship/friendships";
import { RATE_LIMIT_RULES, createIpRateLimiter } from "@/infrastructure/ratelimit/upstash";

const db = createDb();
const users = createDrizzleUserRepository(db);
const friendships = createDrizzleFriendshipRepository(db);
const restaurants = createDrizzleRestaurantRepository(db);
const ratings = createDrizzleRatingRepository(db);
const restaurantLocations = createDrizzleRestaurantLocationRepository(db);
const reviews = createDrizzleReviewRepository(db);
const mapsLinks = createGoogleShortLinkResolver();
const helpfulVotes = createDrizzleHelpfulVoteRepository(db);
const favorites = createDrizzleFavoriteRepository(db);
const hasher = bcryptPasswordHasher;
const versusVotes = createDrizzleVersusRepository(db);
const panettoneVotes = createDrizzlePanettoneVoteRepository(db);
// Lista de admins (spec 003, FR-002): configuración del servidor, nunca del código.
const adminEmails = parseAdminAllowlist(process.env.ADMIN_EMAILS);
const getAdminAccess = createGetAdminAccess({ users, adminEmails });
const raffle = createDrizzleRaffleRepository(db);
const now = () => new Date();
const rooms = createDrizzleRoomRepository(db);

export const useCases = {
  ...createFriendshipUseCases({ users, friendships }),
  createRoom: createCreateRoom({ users, restaurants, rooms, secrets: roomSecrets, now }),
  voteRoom: createVoteRoom({ users, rooms, secrets: roomSecrets, now }),
  closeRoom: createCloseRoom({ rooms, now }),
  getRoom: createGetRoom({ rooms, secrets: roomSecrets, now }),
  listMyRooms: createListMyRooms({ rooms, now }),
  purgeRooms: createPurgeRooms({ rooms, now }),
  getPanettoneVoting: createGetPanettoneVoting({ votes: panettoneVotes }),
  votePanettone: createVotePanettone({ votes: panettoneVotes, users }),
  getVersus: createGetVersus({ votes: versusVotes, restaurants, users }),
  voteVersus: createVoteVersus({ votes: versusVotes, restaurants, users }),
  registerWithPassword: createRegisterWithPassword({ users, hasher }),
  authenticateWithPassword: createAuthenticateWithPassword({ users, hasher }),
  signInWithGoogle: createSignInWithGoogle({ users, adminEmails }),
  getAdminAccess,
  postSignInDestination: createPostSignInDestination({ getAdminAccess }),
  chooseUsername: createChooseUsername({ users }),
  checkUsernameAvailability: createCheckUsernameAvailability({ users }),
  getUserById: createGetUserById({ users }),
  getMyProfile: createGetMyProfile({ users, reviews, visibility: favorites }),
  getPublicProfile: createGetPublicProfile({ users, reviews, favorites, visibility: favorites, adminEmails }),
  setFavorite: createSetFavorite({ users, favorites }),
  listMyFavorites: createListMyFavorites({ favorites }),
  setFavoritesVisibility: createSetFavoritesVisibility({ visibility: favorites }),
  listActiveRestaurants: createListActiveRestaurants({ restaurants }),
  listCatalogRestaurants: createListCatalogRestaurants({ restaurants, ratings }),
  listAvailableCategories: createListAvailableCategories({ restaurants }),
  listRouletteRestaurants: createListRouletteRestaurants({ restaurants, ratings }),
  listMapRestaurants: createListMapRestaurants({ restaurants, ratings, locations: restaurantLocations }),
  getRestaurantBySlug: createGetRestaurantBySlug({ restaurants }),
  getRestaurantDetail: createGetRestaurantDetail({ restaurants, ratings }),
  rateRestaurant: createRateRestaurant({ users, restaurants, ratings }),
  getMyRating: createGetMyRating({ ratings }),
  listRestaurantReviews: createListRestaurantReviews({ reviews, adminEmails }),
  getViewerReviewState: createGetViewerReviewState({ users, ratings, helpfulVotes, favorites }),
  setReviewHelpful: createSetReviewHelpful({ users, reviews, helpfulVotes }),
  joinRaffle: createJoinRaffle({ users, raffle, now }),
  getMyRaffleStatus: createGetMyRaffleStatus({ raffle, now }),
  listRaffleEntries: createListRaffleEntries({ raffle, getAdminAccess }),
  drawRaffleWinners: createDrawRaffleWinners({ raffle, getAdminAccess, now, randomInt: secureRandomInt }),
  drawReplacementWinner: createDrawReplacementWinner({ raffle, getAdminAccess, now, randomInt: secureRandomInt }),
  markRaffleWinnerClaimed: createMarkRaffleWinnerClaimed({ raffle, getAdminAccess, now }),
  listRaffleWinners: createListRaffleWinners({ raffle, getAdminAccess, now }),
  listRestaurantLocations: createListRestaurantLocations({ locations: restaurantLocations, getAdminAccess }),
  resolveLocationInput: createResolveLocationInput({ links: mapsLinks, getAdminAccess }),
  setRestaurantLocation: createSetRestaurantLocation({ locations: restaurantLocations, getAdminAccess }),
};

// Helper de petición: app/ lo toma de aquí porque no puede importar infrastructure/ directamente.
export { clientIpFromHeaders } from "@/infrastructure/ratelimit/client-ip";

export const rateLimiters = {
  friendshipMutation: createIpRateLimiter(RATE_LIMIT_RULES.friendshipMutation),
  friendshipSearch: createIpRateLimiter(RATE_LIMIT_RULES.friendshipSearch),
  versus: createIpRateLimiter({ name: "versus", limit: 10, window: "1 h" }),
  login: createIpRateLimiter(RATE_LIMIT_RULES.login),
  register: createIpRateLimiter(RATE_LIMIT_RULES.register),
  // Se usa con la clave `user:<id>`, no con la IP.
  rating: createIpRateLimiter(RATE_LIMIT_RULES.rating),
  // Se usa con la clave `user:<id>`.
  helpful: createIpRateLimiter(RATE_LIMIT_RULES.helpful),
  // Se usa con la clave `user:<id>`.
  favorite: createIpRateLimiter(RATE_LIMIT_RULES.favorite),
  // Se usa con la clave `user:<id>`.
  raffle: createIpRateLimiter(RATE_LIMIT_RULES.raffle),
  // Se usa con la clave `user:<id>`.
  panettoneVote: createIpRateLimiter(RATE_LIMIT_RULES.panettoneVote),
  // Se usa con la clave `user:<id>`.
  roomCreate: createIpRateLimiter(RATE_LIMIT_RULES.roomCreate),
  roomVote: createIpRateLimiter(RATE_LIMIT_RULES.roomVote),
};
