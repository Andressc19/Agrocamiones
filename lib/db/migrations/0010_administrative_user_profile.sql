ALTER TABLE "administrative_members" ADD COLUMN "first_name" varchar(100);--> statement-breakpoint
ALTER TABLE "administrative_members" ADD COLUMN "last_name" varchar(100);--> statement-breakpoint
ALTER TABLE "administrative_members" ADD COLUMN "phone" varchar(40);--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "first_name" varchar(100);--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "last_name" varchar(100);--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "phone" varchar(40);