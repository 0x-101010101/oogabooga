CREATE TABLE IF NOT EXISTS "daily_volume" (
	"id" serial PRIMARY KEY NOT NULL,
	"asset_address" varchar(42) NOT NULL,
	"chain_id" numeric NOT NULL,
	"date" timestamp NOT NULL,
	"total_volume" numeric NOT NULL,
	"block_number" numeric NOT NULL,
	"volume" numeric NOT NULL,
	"price" numeric NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "daily_volume" ADD CONSTRAINT "daily_volume_asset_address_asset_data_address_fk" FOREIGN KEY ("asset_address") REFERENCES "public"."asset_data"("address") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_asset_date" ON "daily_volume" USING btree ("asset_address","date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_chain_date" ON "daily_volume" USING btree ("chain_id","date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_asset_block_number" ON "daily_volume" USING btree ("asset_address","block_number");