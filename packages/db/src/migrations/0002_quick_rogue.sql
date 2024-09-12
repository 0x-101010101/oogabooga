CREATE TABLE IF NOT EXISTS "notification_banners" (
	"id" serial PRIMARY KEY NOT NULL,
	"header" text,
	"message" text NOT NULL
);
