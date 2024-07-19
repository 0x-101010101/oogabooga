CREATE TABLE IF NOT EXISTS "request_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_ip" text,
	"client_unique_id" text,
	"service_id" text,
	"route" text,
	"response_code" text,
	"time" timestamp
);
