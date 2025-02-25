CREATE TABLE IF NOT EXISTS "daily_volume_data" (
	"asset_address" varchar(42) NOT NULL,
	"chain_id" numeric NOT NULL,
	"date" timestamp NOT NULL,
	"volume" numeric NOT NULL,
	"total_volume" numeric NOT NULL,
	"price" numeric NOT NULL
);

--> statement-breakpoint
DROP TABLE "asset_data" CASCADE;--> statement-breakpoint
DROP TABLE "volume_data" CASCADE;--> statement-breakpoint
CREATE INDEX "idx_asset_date_volume" ON "daily_volume_data" USING btree ("asset_address","date","total_volume");--> statement-breakpoint
CREATE INDEX "idx_chain_date_volume" ON "daily_volume_data" USING btree ("chain_id","date","total_volume");