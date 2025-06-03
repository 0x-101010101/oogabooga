CREATE TYPE "public"."api_tier" AS ENUM('basic', 'pro');--> statement-breakpoint
CREATE TABLE "api_keys" (
	"hashed_api_key" char(44) PRIMARY KEY NOT NULL,
	"note" text,
	"api_tier" "api_tier" DEFAULT 'basic',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_banners" (
	"id" serial PRIMARY KEY NOT NULL,
	"header" text,
	"message" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "request_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_ip" text,
	"client_unique_id" text,
	"service_id" text,
	"route" text,
	"response_code" text,
	"time" timestamp
);
