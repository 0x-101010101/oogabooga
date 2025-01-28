CREATE TABLE IF NOT EXISTS "price_data" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"address" varchar(42) NOT NULL,
	"block_number" bigint NOT NULL,
	"price" numeric(78, 0) NOT NULL,
	"timestamp" timestamp NOT NULL,
	"created_at" timestamp,
	CONSTRAINT "price_data_address_unique" UNIQUE("address")
);
