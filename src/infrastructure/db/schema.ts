import { sql } from "drizzle-orm";
// Rutas relativas con extensión: `pnpm db:seed` corre este archivo con Node, que no conoce el alias "@/".
import { PANETTONE_SLUGS } from "../../domain/panettone/choices.ts";
import { FOOD_CATEGORIES } from "../../domain/restaurant/category.ts";
import { COCHABAMBA_AREA } from "../../domain/restaurant/location.ts";
import {
  NICKNAME_COLUMN_LENGTH,
  ROOM_MAX_OPTIONS,
  ROOM_MAX_PARTICIPANTS,
} from "../../domain/room/room.ts";
import {
  type AnyPgColumn,
  boolean,
  check,
  doublePrecision,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// Modelo de datos de docs/SPEC.md §3.

export const userRole = pgEnum("user_role", ["user", "admin"]);
export const restaurantStatus = pgEnum("restaurant_status", ["active", "hidden"]);
export const foodCategory = pgEnum("food_category", FOOD_CATEGORIES);
export const ratingStatus = pgEnum("rating_status", ["visible", "hidden"]);
export const suggestionStatus = pgEnum("suggestion_status", ["pending", "approved", "rejected"]);
export const reportStatus = pgEnum("report_status", ["open", "resolved"]);

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Nombre público (@usuario). Null hasta que la cuenta de Google lo elija en el onboarding.
    username: varchar("username", { length: 20 }),
    // Toda cuenta entra por Google, por contraseña, o por ambos. Varios NULL no chocan
    // en un índice único, así que las cuentas de contraseña no se pisan entre sí.
    googleId: text("google_id").unique(),
    passwordHash: text("password_hash"),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    avatarUrl: text("avatar_url"),
    role: userRole("role").notNull().default("user"),
    // Si los favoritos se ven en el perfil público.
    favoritesPublic: boolean("favorites_public").notNull().default(true),
    createdAt,
  },
  (table) => [
    // SPEC §3: el username es único sin distinguir mayúsculas.
    uniqueIndex("users_username_lower_unique").on(sql`lower(${table.username})`),
    // SPEC §3: toda cuenta entra por al menos un método.
    check(
      "users_auth_method_check",
      sql`${table.googleId} is not null or ${table.passwordHash} is not null`,
    ),
    // Mismas reglas que src/domain/user/username.ts, respaldadas en la base.
    check(
      "users_username_format_check",
      sql`${table.username} is null or ${table.username} ~ '^[a-zA-Z0-9_]{3,20}$'`,
    ),
  ],
);

/** Relación privada entre dos cuentas, con una sola fila por par. */
export const friendships = pgTable("friendships", {
  requesterId: uuid("requester_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  recipientId: uuid("recipient_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").$type<"pending" | "accepted">().notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("friendships_pair_unique").on(sql`least(${table.requesterId}, ${table.recipientId})`, sql`greatest(${table.requesterId}, ${table.recipientId})`),
  index("friendships_requester_idx").on(table.requesterId, table.status),
  index("friendships_recipient_idx").on(table.recipientId, table.status),
  check("friendships_no_self_check", sql`${table.requesterId} <> ${table.recipientId}`),
  check("friendships_status_check", sql`${table.status} in ('pending', 'accepted')`),
  check("friendships_accepted_at_check", sql`(${table.status} = 'accepted') = (${table.acceptedAt} is not null)`),
]);

export const restaurants = pgTable(
  "restaurants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    zone: text("zone").notNull(),
    address: text("address").notNull(),
    // Opcionales: una pollería aprobada desde una sugerencia puede no traer link ni foto.
    mapsUrl: text("maps_url"),
    photoUrl: text("photo_url"),
    status: restaurantStatus("status").notNull().default("active"),
    category: foodCategory("category").notNull().default("chicken"),
    // Spec 004: opcionales; un local sin ubicación solo no sale en el mapa.
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    createdAt,
  },
  (table) => [
    index("restaurants_zone_idx").on(table.zone),
    check("restaurants_location_pair_check", sql`(${table.latitude} is null) = (${table.longitude} is null)`),
    // Mismos límites que src/domain/restaurant/location.ts. Con NULL el CHECK no rechaza.
    check(
      "restaurants_location_area_check",
      sql`${table.latitude} between ${sql.raw(String(COCHABAMBA_AREA.minLatitude))} and ${sql.raw(String(COCHABAMBA_AREA.maxLatitude))} and ${table.longitude} between ${sql.raw(String(COCHABAMBA_AREA.minLongitude))} and ${sql.raw(String(COCHABAMBA_AREA.maxLongitude))}`,
    ),
  ],
);

export const ratings = pgTable(
  "ratings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    // SPEC §3: cuatro criterios fijos, cada uno del 1 al 10 (ver src/domain/rating/criteria.ts).
    flavorScore: smallint("flavor_score").notNull(),
    portionScore: smallint("portion_score").notNull(),
    serviceScore: smallint("service_score").notNull(),
    placeScore: smallint("place_score").notNull(),
    comment: varchar("comment", { length: 280 }),
    status: ratingStatus("status").notNull().default("visible"),
    // SPEC §4 regla 8: oculta solo el comentario; la nota sigue contando.
    commentStatus: ratingStatus("comment_status").notNull().default("visible"),
    createdAt,
    // Sin uso en v1: los votos no se editan (SPEC regla 1).
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // SPEC regla 1: una sola calificación por usuario y pollería, garantizado por la base.
    uniqueIndex("ratings_user_restaurant_unique").on(table.userId, table.restaurantId),
    index("ratings_restaurant_idx").on(table.restaurantId),
    // Lista de reseñas de una pollería, de la más reciente a la más antigua, sin ordenar en memoria.
    index("ratings_restaurant_feed_idx").on(
      table.restaurantId,
      table.status,
      table.createdAt.desc(),
      table.id.desc(),
    ),
    check("ratings_flavor_score_range", sql`${table.flavorScore} between 1 and 10`),
    check("ratings_portion_score_range", sql`${table.portionScore} between 1 and 10`),
    check("ratings_service_score_range", sql`${table.serviceScore} between 1 and 10`),
    check("ratings_place_score_range", sql`${table.placeScore} between 1 and 10`),
  ],
);

export const suggestions = pgTable(
  "suggestions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    zone: text("zone").notNull(),
    address: text("address").notNull(),
    mapsUrl: text("maps_url"),
    status: suggestionStatus("status").notNull().default("pending"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt,
  },
  (table) => [index("suggestions_status_idx").on(table.status)],
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ratingId: uuid("rating_id")
      .notNull()
      .references(() => ratings.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    status: reportStatus("status").notNull().default("open"),
    createdAt,
  },
  (table) => [index("reports_status_idx").on(table.status)],
);

export const ratingHelpfulVotes = pgTable(
  "rating_helpful_votes",
  {
    ratingId: uuid("rating_id")
      .notNull()
      .references(() => ratings.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt,
  },
  // Una marca "Útil" por persona y reseña, garantizado por la base (SPEC regla 9).
  (table) => [primaryKey({ columns: [table.ratingId, table.userId] })],
);

/** Locales guardados por cada usuario. */
export const favorites = pgTable(
  "favorites",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.userId, table.restaurantId] })],
);

/** Votos del duelo, independientes de las calificaciones. */
export const versusVotes = pgTable("versus_votes", {
  duelId: text("duel_id").notNull(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  choice: text("choice").$type<"lolo-chicken" | "ricono">().notNull().references(() => restaurants.slug),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  primaryKey({ columns: [table.duelId, table.userId] }),
  check("versus_duel_check", sql`${table.duelId} = 'lolo-vs-ricono'`),
  check("versus_choice_check", sql`${table.choice} in ('lolo-chicken', 'ricono')`),
]);
/**
 * Upvote del Especial Navidad: la clave primaria es user_id, así que cada persona vota una sola vez,
 * elige un solo panetón y no puede cambiarlo (respaldado en la base, no solo en código).
 */
export const panettoneVotes = pgTable(
  "panettone_votes",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    panettoneSlug: text("panettone_slug").notNull(),
    createdAt,
  },
  (table) => [
    // La lista de candidatos viene del dominio (src/domain/panettone/choices.ts).
    check(
      "panettone_votes_slug_check",
      sql`${table.panettoneSlug} in (${sql.raw(PANETTONE_SLUGS.map((slug) => `'${slug}'`).join(", "))})`,
    ),
    index("panettone_votes_slug_idx").on(table.panettoneSlug),
  ],
);

/** Sorteo de 100 pollos. La fecha límite de participación se valida en el servidor, no aquí. */
export const raffleEntries = pgTable(
  "raffle_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fullName: varchar("full_name", { length: 80 }).notNull(),
    phone: varchar("phone", { length: 8 }).notNull(),
    createdAt,
  },
  (table) => [
    // Una participación por cuenta y por celular, garantizado por la base.
    unique("raffle_entries_user_unique").on(table.userId),
    unique("raffle_entries_phone_unique").on(table.phone),
    index("raffle_entries_created_at_idx").on(table.createdAt),
    // Celular boliviano: 8 dígitos que empiezan con 6 o 7.
    check("raffle_entries_phone_format_check", sql`${table.phone} ~ '^[67][0-9]{7}$'`),
    check(
      "raffle_entries_full_name_length_check",
      sql`char_length(btrim(${table.fullName})) between 5 and 80`,
    ),
  ],
);

/** Solo se agregan filas: un sorteo inicial (único en la vida) y los de reemplazo que haga falta. */
export const raffleDraws = pgTable(
  "raffle_draws",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").$type<"initial" | "replacement">().notNull(),
    drawnBy: uuid("drawn_by").references(() => users.id, { onDelete: "set null" }),
    drawnAt: timestamp("drawn_at", { withTimezone: true }).notNull().defaultNow(),
    requestedCount: integer("requested_count").notNull(),
    // Cuántas participaciones confirmadas había al sortear.
    eligibleCount: integer("eligible_count").notNull(),
    reason: text("reason"),
  },
  (table) => [
    uniqueIndex("raffle_draws_single_initial_unique").on(table.kind).where(sql`${table.kind} = 'initial'`),
    check("raffle_draws_kind_check", sql`${table.kind} in ('initial', 'replacement')`),
    check("raffle_draws_requested_count_check", sql`${table.requestedCount} > 0`),
    check("raffle_draws_eligible_count_check", sql`${table.eligibleCount} >= 0`),
    check(
      "raffle_draws_reason_check",
      sql`${table.kind} <> 'replacement' or (${table.reason} is not null and char_length(btrim(${table.reason})) between 5 and 200)`,
    ),
  ],
);

/**
 * Estado derivado, no guardado: reclamado si claimed_at no es null; vencido si claimed_at es null
 * y now() > claim_deadline_at; pendiente en otro caso.
 */
export const raffleWinners = pgTable(
  "raffle_winners",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    drawId: uuid("draw_id")
      .notNull()
      .references(() => raffleDraws.id, { onDelete: "cascade" }),
    // Nulo si la entrada se borra (ON DELETE SET NULL). El UNIQUE sigue valiendo: los NULL no chocan.
    entryId: uuid("entry_id").references(() => raffleEntries.id, { onDelete: "set null" }),
    // Nombre y celular del ganador se copian al sortear precisamente por si la entrada se borra
    // (por ejemplo al borrar la cuenta): el premio se puede seguir reclamando.
    fullName: varchar("full_name", { length: 80 }).notNull(),
    phone: varchar("phone", { length: 8 }).notNull(),
    claimDeadlineAt: timestamp("claim_deadline_at", { withTimezone: true }).notNull(),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    claimedBy: uuid("claimed_by").references(() => users.id, { onDelete: "set null" }),
    replacesWinnerId: uuid("replaces_winner_id").references((): AnyPgColumn => raffleWinners.id),
    createdAt,
  },
  (table) => [
    // Una entrada gana una sola vez; un premio vencido tiene a lo sumo un reemplazo.
    unique("raffle_winners_entry_unique").on(table.entryId),
    unique("raffle_winners_replaces_unique").on(table.replacesWinnerId),
    index("raffle_winners_draw_idx").on(table.drawId),
    check(
      "raffle_winners_claimed_after_created_check",
      sql`${table.claimedAt} is null or ${table.claimedAt} >= ${table.createdAt}`,
    ),
  ],
);

/** Salas "¿Dónde comemos hoy?" (spec 007). Abierta = closed_at null y expires_at en el futuro. */
export const rooms = pgTable(
  "rooms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Parte secreta del link. Se guarda en claro porque "Mi perfil" tiene que volver a mostrarlo.
    token: text("token").notNull().unique(),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt,
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
  },
  (table) => [index("rooms_creator_idx").on(table.creatorId)],
);

export const roomOptions = pgTable(
  "room_options",
  {
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.roomId, table.restaurantId] }),
    unique("room_options_position_unique").on(table.roomId, table.position),
    check("room_options_position_check", sql`${table.position} between 1 and ${sql.raw(String(ROOM_MAX_OPTIONS))}`),
  ],
);

export const roomParticipants = pgTable(
  "room_participants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    // El tope de personas lo garantizan el rango de slot y su unicidad por sala.
    slot: smallint("slot").notNull(),
    nickname: varchar("nickname", { length: NICKNAME_COLUMN_LENGTH }).notNull(),
    keyHash: text("key_hash").notNull(),
  },
  (table) => [
    unique("room_participants_slot_unique").on(table.roomId, table.slot),
    unique("room_participants_key_unique").on(table.roomId, table.keyHash),
    unique("room_participants_room_id_unique").on(table.roomId, table.id),
    uniqueIndex("room_participants_nickname_unique").on(table.roomId, sql`lower(${table.nickname})`),
    check("room_participants_slot_check", sql`${table.slot} between 1 and ${sql.raw(String(ROOM_MAX_PARTICIPANTS))}`),
  ],
);

/** Una marca por persona y local; las FK compuestas impiden mezclar salas. */
export const roomChoices = pgTable(
  "room_choices",
  {
    participantId: uuid("participant_id").notNull(),
    restaurantId: uuid("restaurant_id").notNull(),
    roomId: uuid("room_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.participantId, table.restaurantId] }),
    foreignKey({
      name: "room_choices_participant_fk",
      columns: [table.roomId, table.participantId],
      foreignColumns: [roomParticipants.roomId, roomParticipants.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "room_choices_option_fk",
      columns: [table.roomId, table.restaurantId],
      foreignColumns: [roomOptions.roomId, roomOptions.restaurantId],
    }).onDelete("cascade"),
  ],
);
