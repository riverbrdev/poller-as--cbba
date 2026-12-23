CREATE TABLE "panettone_votes" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"panettone_slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "panettone_votes_slug_check" CHECK ("panettone_votes"."panettone_slug" in ('donofrio', 'arcor', 'pil', 'hipermaxi', 'la-suprema'))
);
--> statement-breakpoint
ALTER TABLE "panettone_votes" ADD CONSTRAINT "panettone_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "panettone_votes_slug_idx" ON "panettone_votes" USING btree ("panettone_slug");