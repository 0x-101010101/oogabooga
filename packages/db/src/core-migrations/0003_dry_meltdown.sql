CREATE TABLE IF NOT EXISTS "volume_data" (
	"asset_address" varchar(42) NOT NULL,
	"chain_id" numeric NOT NULL,
	"date" timestamp NOT NULL,
	"volume" numeric NOT NULL,
	"total_volume" numeric NOT NULL,
	"price" numeric NOT NULL
);
--> statement-breakpoint
DROP TABLE "asset_data" CASCADE;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_asset_date" ON "volume_data" USING btree ("asset_address","date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_chain_date" ON "volume_data" USING btree ("chain_id","date");