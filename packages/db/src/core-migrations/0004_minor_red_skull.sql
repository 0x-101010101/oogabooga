CREATE TABLE "ooga_rewards_info" (
	"id" serial PRIMARY KEY NOT NULL,
	"chain_id" integer NOT NULL,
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
CREATE TABLE "ooga_rewards_processing_stats" (
	"id" serial PRIMARY KEY NOT NULL,
	"chain_id" integer NOT NULL,
	"last_synchronized_block" bigint NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
