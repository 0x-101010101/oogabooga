CREATE TABLE IF NOT EXISTS "tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "tags_label_unique" UNIQUE("label")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "token_tags" (
	"token_id" integer,
	"tag_id" integer,
	CONSTRAINT "token_tags_tag_id_token_id_pk" PRIMARY KEY("tag_id","token_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "tokens" (
	"id" serial PRIMARY KEY NOT NULL,
	"chain_id" bigint NOT NULL,
	"address" varchar(42) NOT NULL,
	"decimals" smallint NOT NULL,
	"symbol" text NOT NULL,
	"name" text NOT NULL,
	"token_uri" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "tokens_address_chain_id_unique" UNIQUE("address","chain_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "token_tags" ADD CONSTRAINT "token_tags_token_id_tokens_id_fk" FOREIGN KEY ("token_id") REFERENCES "public"."tokens"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "token_tags" ADD CONSTRAINT "token_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
