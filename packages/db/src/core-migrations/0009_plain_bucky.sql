ALTER TABLE "daily_volume_data" ADD CONSTRAINT "daily_volume_data_asset_address_chain_id_date_total_volume_pk" PRIMARY KEY("asset_address","chain_id","date","total_volume");--> statement-breakpoint
ALTER TABLE "user_fees_data" ADD CONSTRAINT "fees-pk" PRIMARY KEY("txn_hash");--> statement-breakpoint
ALTER TABLE "tokens" ADD COLUMN "on_twap" boolean DEFAULT true NOT NULL;