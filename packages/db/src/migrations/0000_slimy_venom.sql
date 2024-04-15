CREATE TABLE IF NOT EXISTS "api_keys" (
	"hashed_api_key" char(44) PRIMARY KEY NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
