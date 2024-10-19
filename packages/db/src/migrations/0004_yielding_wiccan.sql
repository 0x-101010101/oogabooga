CREATE TABLE IF NOT EXISTS "reward_confirmations" (
	"reward_code" char(8) PRIMARY KEY NOT NULL,
	"passphrase" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "passphrase" (
	"passphrase" text PRIMARY KEY NOT NULL,
	"reward_code" char(8) NOT NULL,
	"address" varchar(42) NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "rewards" (
	"code" char(8) PRIMARY KEY NOT NULL,
	"twitter_user_id" bigint NOT NULL,
	"tweet_text" text NOT NULL,
	"twitter_username" text NOT NULL,
	"tweet_id" bigint NOT NULL,
	"tweet_conversation_id" bigint NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "rewards_tweet_id_unique" UNIQUE("tweet_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reward_confirmations" ADD CONSTRAINT "reward_confirmations_reward_code_rewards_code_fk" FOREIGN KEY ("reward_code") REFERENCES "public"."rewards"("code") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reward_confirmations" ADD CONSTRAINT "reward_confirmations_passphrase_passphrase_passphrase_fk" FOREIGN KEY ("passphrase") REFERENCES "public"."passphrase"("passphrase") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "passphrase" ADD CONSTRAINT "passphrase_reward_code_rewards_code_fk" FOREIGN KEY ("reward_code") REFERENCES "public"."rewards"("code") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
