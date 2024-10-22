CREATE TABLE IF NOT EXISTS "ooga_buck_api_keys" (
	"hashed_api_key" char(44) PRIMARY KEY NOT NULL,
	"user" varchar(10),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "reward_author_api_keys" (
	"reward_code" char(8) PRIMARY KEY NOT NULL,
	"ooga_buck_hashed_api_key" char(44) NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reward_author_api_keys" ADD CONSTRAINT "reward_author_api_keys_reward_code_rewards_code_fk" FOREIGN KEY ("reward_code") REFERENCES "public"."rewards"("code") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reward_author_api_keys" ADD CONSTRAINT "reward_author_api_keys_ooga_buck_hashed_api_key_ooga_buck_api_keys_hashed_api_key_fk" FOREIGN KEY ("ooga_buck_hashed_api_key") REFERENCES "public"."ooga_buck_api_keys"("hashed_api_key") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
