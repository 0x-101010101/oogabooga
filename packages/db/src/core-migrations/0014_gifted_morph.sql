DROP INDEX "idx_request_logs";--> statement-breakpoint
CREATE INDEX "idx_request_logs_client_unique_id" ON "request_logs" USING btree ("client_unique_id");--> statement-breakpoint
CREATE INDEX "idx_request_logs" ON "request_logs" USING brin ("time");