CREATE TYPE fee_holder AS ENUM ('OB_ROUTER', 'OB_FEE_VAULT');
CREATE TABLE IF NOT EXISTS "fees_price_evolution" (
	"id" serial PRIMARY KEY NOT NULL,
	"address" varchar(42) NOT NULL,
	"price" real NOT NULL,
	"amountDelta" numeric(78, 0) NOT NULL,
	"decimals" integer NOT NULL,
	"holder" "fee_holder" NOT NULL
);
