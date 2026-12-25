CREATE TYPE "public"."food_category" AS ENUM('chicken', 'burger', 'pizza');--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "category" "food_category" DEFAULT 'chicken' NOT NULL;