ALTER TABLE "categories" ADD COLUMN "normalized_name" varchar(120);--> statement-breakpoint
UPDATE "categories" SET "normalized_name" = lower(normalize("name", NFKC));--> statement-breakpoint
ALTER TABLE "categories" ALTER COLUMN "normalized_name" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "categories_normalized_name_unique" ON "categories" USING btree ("normalized_name");