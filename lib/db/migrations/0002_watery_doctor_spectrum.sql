CREATE TABLE "currencies" (
	"code" varchar(3) PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"symbol" varchar(8) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
INSERT INTO "currencies" ("code", "name", "symbol", "is_active", "sort_order") VALUES
	('COP', 'Peso colombiano', '$', true, 1),
	('USD', 'Dólar estadounidense', 'US$', true, 2),
	('VES', 'Bolívar venezolano', 'Bs.', true, 3);
--> statement-breakpoint
INSERT INTO "currencies" ("code", "name", "symbol", "is_active", "sort_order")
SELECT DISTINCT "price_currency", "price_currency", "price_currency", true, 100
FROM "products"
WHERE "price_currency" IS NOT NULL
ON CONFLICT ("code") DO NOTHING;
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_price_currency_currencies_code_fk" FOREIGN KEY ("price_currency") REFERENCES "public"."currencies"("code") ON DELETE restrict ON UPDATE cascade;
