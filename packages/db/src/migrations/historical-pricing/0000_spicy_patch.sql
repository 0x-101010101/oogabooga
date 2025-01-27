CREATE TABLE IF NOT EXISTS "pools" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text,
	"address" varchar(42) NOT NULL,
	"symbol" text NOT NULL,
	"dex" text NOT NULL,
	"created_at" timestamp,
	CONSTRAINT "pools_address_unique" UNIQUE("address")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "price_data" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pool_id" numeric(78, 0) NOT NULL,
	"block_number" bigint NOT NULL,
	"price" numeric(78, 0) NOT NULL,
	"timestamp" timestamp NOT NULL,
	"created_at" timestamp
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "price_data" ADD CONSTRAINT "price_data_pool_id_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "public"."pools"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
