CREATE TABLE "quote_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer GENERATED ALWAYS AS IDENTITY (sequence name "quote_requests_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"submission_id" uuid NOT NULL,
	"customer_name" varchar(200) NOT NULL,
	"customer_phone" varchar(40) NOT NULL,
	"destination" varchar(20) NOT NULL,
	"needs_identification" boolean NOT NULL,
	"machine_brand" varchar(200),
	"machine_model" varchar(200),
	"reference" varchar(200),
	"description" text,
	"items" jsonb NOT NULL,
	"photos" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quote_requests_submission_id_unique" UNIQUE("submission_id")
);
--> statement-breakpoint
CREATE INDEX "quote_requests_phone_created_idx" ON "quote_requests" USING btree ("customer_phone","created_at");