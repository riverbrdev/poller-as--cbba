CREATE TABLE "room_choices" (
	"participant_id" uuid NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"room_id" uuid NOT NULL,
	CONSTRAINT "room_choices_participant_id_restaurant_id_pk" PRIMARY KEY("participant_id","restaurant_id")
);
--> statement-breakpoint
CREATE TABLE "room_options" (
	"room_id" uuid NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "room_options_room_id_restaurant_id_pk" PRIMARY KEY("room_id","restaurant_id"),
	CONSTRAINT "room_options_position_unique" UNIQUE("room_id","position"),
	CONSTRAINT "room_options_position_check" CHECK ("room_options"."position" between 1 and 6)
);
--> statement-breakpoint
CREATE TABLE "room_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"slot" smallint NOT NULL,
	"nickname" varchar(21) NOT NULL,
	"key_hash" text NOT NULL,
	CONSTRAINT "room_participants_slot_unique" UNIQUE("room_id","slot"),
	CONSTRAINT "room_participants_key_unique" UNIQUE("room_id","key_hash"),
	CONSTRAINT "room_participants_room_id_unique" UNIQUE("room_id","id"),
	CONSTRAINT "room_participants_slot_check" CHECK ("room_participants"."slot" between 1 and 20)
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token" text NOT NULL,
	"creator_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "rooms_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "room_choices" ADD CONSTRAINT "room_choices_participant_fk" FOREIGN KEY ("room_id","participant_id") REFERENCES "public"."room_participants"("room_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_choices" ADD CONSTRAINT "room_choices_option_fk" FOREIGN KEY ("room_id","restaurant_id") REFERENCES "public"."room_options"("room_id","restaurant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_options" ADD CONSTRAINT "room_options_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_options" ADD CONSTRAINT "room_options_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_participants" ADD CONSTRAINT "room_participants_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_creator_id_users_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "room_participants_nickname_unique" ON "room_participants" USING btree ("room_id",lower("nickname"));--> statement-breakpoint
CREATE INDEX "rooms_creator_idx" ON "rooms" USING btree ("creator_id");