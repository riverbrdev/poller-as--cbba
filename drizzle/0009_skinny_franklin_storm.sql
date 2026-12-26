ALTER TABLE "restaurants" ADD COLUMN "latitude" double precision;--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "longitude" double precision;--> statement-breakpoint
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_location_pair_check" CHECK (("restaurants"."latitude" is null) = ("restaurants"."longitude" is null));--> statement-breakpoint
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_location_area_check" CHECK ("restaurants"."latitude" between -17.5 and -17.28 and "restaurants"."longitude" between -66.35 and -65.98);