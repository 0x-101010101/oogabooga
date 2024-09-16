CREATE TABLE IF NOT EXISTS "ooga_rewards_info" (
	"id" serial PRIMARY KEY NOT NULL,
	"current_distribution_amount" numeric(78, 0) NOT NULL,
	"current_cycle_distributed_amount" numeric(78, 0) NOT NULL,
	"pending_amount" numeric(78, 0) NOT NULL,
	"distributed_amount" numeric(78, 0) NOT NULL,
	"acc_rewards_per_share" numeric(78, 0) NOT NULL,
	"last_update_time" numeric(78, 0) NOT NULL,
	"cycle_rewards_percent" numeric(78, 0) NOT NULL,
	"timestamp" integer NOT NULL,
	"block_number" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ooga_rewards_processing_stats" (
	"id" serial PRIMARY KEY NOT NULL,
	"last_synchronized_block" bigint NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "route_events_processing_stats" (
	"id" serial PRIMARY KEY NOT NULL,
	"router_synchronized_blocks" bigint DEFAULT 0 NOT NULL,
	"ob_router_synchronized_blocks" bigint DEFAULT 0 NOT NULL,
	"calculated_volume" numeric NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "route_events_traded_token_unique" (
	"id" serial PRIMARY KEY NOT NULL,
	"address" varchar(42) NOT NULL,
	"first_swap_block" bigint NOT NULL,
	CONSTRAINT "route_events_traded_token_unique_address_unique" UNIQUE("address")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "route_event_user_unique" (
	"id" serial PRIMARY KEY NOT NULL,
	"address" varchar(42) NOT NULL,
	"first_swap_block" bigint NOT NULL,
	CONSTRAINT "route_event_user_unique_address_unique" UNIQUE("address")
);
--> statement-breakpoint
INSERT INTO "ooga_rewards_processing_stats" 
(last_synchronized_block)
VALUES
('3121385');
--> statement-breakpoint
INSERT INTO "route_events_processing_stats" 
(router_synchronized_blocks, ob_router_synchronized_blocks, calculated_volume)
VALUES (0, 0, 0);


