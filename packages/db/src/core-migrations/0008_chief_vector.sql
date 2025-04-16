DROP TABLE "ooga_rewards_processing_stats" CASCADE;--> statement-breakpoint
ALTER TABLE "ooga_rewards_info" ADD COLUMN "total_allocation" numeric(78, 0) NOT NULL;