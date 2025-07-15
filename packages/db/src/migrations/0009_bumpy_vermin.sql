DROP TABLE "ooga_rewards_info" CASCADE;--> statement-breakpoint
DROP TABLE "ooga_rewards_processing_stats" CASCADE;--> statement-breakpoint
ALTER TABLE "request_logs" DROP COLUMN "client_ip";--> statement-breakpoint
ALTER TABLE "request_logs" DROP COLUMN "service_id";--> statement-breakpoint
ALTER TABLE "request_logs" DROP COLUMN "route";--> statement-breakpoint
ALTER TABLE "request_logs" DROP COLUMN "response_code";