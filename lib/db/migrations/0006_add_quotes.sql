CREATE TABLE "quote_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quote_id" uuid NOT NULL,
	"product_id" uuid,
	"product_sku" varchar(80) NOT NULL,
	"product_name" varchar(200) NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price" numeric(14, 2) NOT NULL,
	"line_total" numeric(14, 2) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "quote_items_quantity_positive" CHECK ("quote_items"."quantity" > 0),
	CONSTRAINT "quote_items_unit_price_nonnegative" CHECK ("quote_items"."unit_price" >= 0),
	CONSTRAINT "quote_items_line_total_matches" CHECK ("quote_items"."line_total" = "quote_items"."quantity" * "quote_items"."unit_price")
);
--> statement-breakpoint
CREATE TABLE "quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer GENERATED ALWAYS AS IDENTITY (sequence name "quotes_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"public_token" varchar(64) NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"customer_name" varchar(200) NOT NULL,
	"customer_document" varchar(40),
	"customer_email" varchar(200),
	"customer_phone" varchar(40),
	"currency" varchar(3) NOT NULL,
	"total" numeric(14, 2) DEFAULT '0' NOT NULL,
	"notes" text,
	"valid_until" timestamp with time zone NOT NULL,
	"rejection_reason" text,
	"decision_source" varchar(20),
	"created_by_user_id" text,
	"decided_by_user_id" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quotes_status_valid" CHECK ("quotes"."status" in ('pending', 'accepted', 'rejected')),
	CONSTRAINT "quotes_decision_source_valid" CHECK ("quotes"."decision_source" is null or "quotes"."decision_source" in ('customer', 'staff')),
	CONSTRAINT "quotes_total_nonnegative" CHECK ("quotes"."total" >= 0),
	CONSTRAINT "quotes_decision_pair" CHECK (("quotes"."status" = 'pending') = ("quotes"."decided_at" is null)),
	CONSTRAINT "quotes_decision_source_pair" CHECK (("quotes"."decided_at" is null) = ("quotes"."decision_source" is null)),
	CONSTRAINT "quotes_customer_only_accepts" CHECK ("quotes"."decision_source" is distinct from 'customer' or "quotes"."status" = 'accepted'),
	CONSTRAINT "quotes_rejection_reason_only_rejected" CHECK ("quotes"."rejection_reason" is null or "quotes"."status" = 'rejected')
);
--> statement-breakpoint
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_currency_currencies_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currencies"("code") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_decided_by_user_id_user_id_fk" FOREIGN KEY ("decided_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quote_items_quote_id_idx" ON "quote_items" USING btree ("quote_id");--> statement-breakpoint
CREATE UNIQUE INDEX "quotes_number_unique" ON "quotes" USING btree ("number");--> statement-breakpoint
CREATE UNIQUE INDEX "quotes_public_token_unique" ON "quotes" USING btree ("public_token");--> statement-breakpoint
CREATE INDEX "quotes_status_created_idx" ON "quotes" USING btree ("status","created_at");