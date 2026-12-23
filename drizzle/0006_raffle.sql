CREATE TABLE "raffle_draws" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"drawn_by" uuid,
	"drawn_at" timestamp with time zone DEFAULT now() NOT NULL,
	"requested_count" integer NOT NULL,
	"eligible_count" integer NOT NULL,
	"reason" text,
	CONSTRAINT "raffle_draws_kind_check" CHECK ("raffle_draws"."kind" in ('initial', 'replacement')),
	CONSTRAINT "raffle_draws_requested_count_check" CHECK ("raffle_draws"."requested_count" > 0),
	CONSTRAINT "raffle_draws_eligible_count_check" CHECK ("raffle_draws"."eligible_count" >= 0),
	CONSTRAINT "raffle_draws_reason_check" CHECK ("raffle_draws"."kind" <> 'replacement' or ("raffle_draws"."reason" is not null and char_length(btrim("raffle_draws"."reason")) between 5 and 200))
);
--> statement-breakpoint
CREATE TABLE "raffle_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"full_name" varchar(80) NOT NULL,
	"phone" varchar(8) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "raffle_entries_user_unique" UNIQUE("user_id"),
	CONSTRAINT "raffle_entries_phone_unique" UNIQUE("phone"),
	CONSTRAINT "raffle_entries_phone_format_check" CHECK ("raffle_entries"."phone" ~ '^[67][0-9]{7}$'),
	CONSTRAINT "raffle_entries_full_name_length_check" CHECK (char_length(btrim("raffle_entries"."full_name")) between 5 and 80)
);
--> statement-breakpoint
CREATE TABLE "raffle_winners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"draw_id" uuid NOT NULL,
	"entry_id" uuid,
	"full_name" varchar(80) NOT NULL,
	"phone" varchar(8) NOT NULL,
	"claim_deadline_at" timestamp with time zone NOT NULL,
	"claimed_at" timestamp with time zone,
	"claimed_by" uuid,
	"replaces_winner_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "raffle_winners_entry_unique" UNIQUE("entry_id"),
	CONSTRAINT "raffle_winners_replaces_unique" UNIQUE("replaces_winner_id"),
	CONSTRAINT "raffle_winners_claimed_after_created_check" CHECK ("raffle_winners"."claimed_at" is null or "raffle_winners"."claimed_at" >= "raffle_winners"."created_at")
);
--> statement-breakpoint
ALTER TABLE "raffle_draws" ADD CONSTRAINT "raffle_draws_drawn_by_users_id_fk" FOREIGN KEY ("drawn_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raffle_entries" ADD CONSTRAINT "raffle_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raffle_winners" ADD CONSTRAINT "raffle_winners_draw_id_raffle_draws_id_fk" FOREIGN KEY ("draw_id") REFERENCES "public"."raffle_draws"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raffle_winners" ADD CONSTRAINT "raffle_winners_entry_id_raffle_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."raffle_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raffle_winners" ADD CONSTRAINT "raffle_winners_claimed_by_users_id_fk" FOREIGN KEY ("claimed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raffle_winners" ADD CONSTRAINT "raffle_winners_replaces_winner_id_raffle_winners_id_fk" FOREIGN KEY ("replaces_winner_id") REFERENCES "public"."raffle_winners"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "raffle_draws_single_initial_unique" ON "raffle_draws" USING btree ("kind") WHERE "raffle_draws"."kind" = 'initial';--> statement-breakpoint
CREATE INDEX "raffle_entries_created_at_idx" ON "raffle_entries" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "raffle_winners_draw_idx" ON "raffle_winners" USING btree ("draw_id");