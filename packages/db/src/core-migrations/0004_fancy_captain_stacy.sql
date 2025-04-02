CREATE TABLE "fees_data" (
	"output_token" varchar(42) NOT NULL,
	"sender" varchar(42) NOT NULL,
	"tx_from" varchar(42) NOT NULL,
	"txn_hash" text NOT NULL,
	"timetsamp" timestamp NOT NULL,
	"total_fee" numeric NOT NULL,
	"positive_slippage" numeric NOT NULL,
	"positive_slippage_in_usd" numeric NOT NULL,
	"executor_fee" numeric NOT NULL,
	"executor_fee_in_usd" numeric NOT NULL,
	"fee_in_asset" numeric NOT NULL,
	"price" numeric
);
--> statement-breakpoint
CREATE UNIQUE INDEX "unique_idx_asset" ON "fees_data" USING btree ("txn_hash");--> statement-breakpoint
CREATE INDEX "idx_asset_tx_hash" ON "fees_data" USING btree ("output_token","txn_hash");--> statement-breakpoint
CREATE INDEX "idx_asset_user" ON "fees_data" USING btree ("output_token","sender","tx_from");