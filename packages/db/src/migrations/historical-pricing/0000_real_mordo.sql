CREATE TABLE IF NOT EXISTS "asset_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"address" varchar(42) NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "asset_data_address_unique" UNIQUE("address")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "price_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"address" varchar(42) NOT NULL,
	"block_number" numeric NOT NULL,
	"price" numeric(78, 0) NOT NULL,
	"timestamp" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "price_data_block_number_unique" UNIQUE("block_number")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "price_data" ADD CONSTRAINT "price_data_address_asset_data_address_fk" FOREIGN KEY ("address") REFERENCES "public"."asset_data"("address") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
