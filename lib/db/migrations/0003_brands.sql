CREATE TABLE "brands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"normalized_name" varchar(120) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "products_brand_idx";--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "brand_id" uuid;
--> statement-breakpoint
CREATE UNIQUE INDEX "brands_normalized_name_unique" ON "brands" USING btree ("normalized_name");
--> statement-breakpoint
WITH brand_variants AS (
	SELECT lower(btrim("brand")) AS "normalized_name", btrim("brand") AS "name", count(*) AS "usage_count"
	FROM "products"
	WHERE "brand" IS NOT NULL AND btrim("brand") <> ''
	GROUP BY lower(btrim("brand")), btrim("brand")
)
INSERT INTO "brands" ("name", "normalized_name")
SELECT DISTINCT ON ("normalized_name") "name", "normalized_name"
FROM brand_variants
ORDER BY "normalized_name", "usage_count" DESC, length("name"), "name" COLLATE "C";
--> statement-breakpoint
UPDATE "products" AS product
SET "brand_id" = brand."id"
FROM "brands" AS brand
WHERE lower(btrim(product."brand")) = brand."normalized_name";
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "products_brand_id_idx" ON "products" USING btree ("brand_id");
--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "brand";
