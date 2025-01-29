CREATE TABLE IF NOT EXISTS "asset_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"address" varchar(42) NOT NULL,
	"chain_id" numeric NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "asset_data_address_unique" UNIQUE("address")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "price_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"address" varchar(42) NOT NULL,
	"block_number" numeric NOT NULL,
	"chain_id" numeric NOT NULL,
	"price" numeric NOT NULL,
	"timestamp" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "uniqueBlockNumber" UNIQUE("block_number","address","chain_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "price_data" ADD CONSTRAINT "price_data_address_asset_data_address_fk" FOREIGN KEY ("address") REFERENCES "public"."asset_data"("address") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
