CREATE TABLE "administrative_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(200) NOT NULL,
	"email" varchar(200) NOT NULL,
	"role_id" uuid NOT NULL,
	"user_id" text,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"invitation_hash" text,
	"invitation_expires_at" timestamp with time zone,
	"last_sent_at" timestamp with time zone,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"activated_at" timestamp with time zone,
	CONSTRAINT "administrative_members_email_unique" UNIQUE("email"),
	CONSTRAINT "administrative_members_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "administrative_members_invitation_hash_unique" UNIQUE("invitation_hash")
);
--> statement-breakpoint
CREATE TABLE "administrative_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"permissions" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "administrative_members" ADD CONSTRAINT "administrative_members_role_id_administrative_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."administrative_roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "administrative_members" ADD CONSTRAINT "administrative_members_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "administrative_members" ADD CONSTRAINT "administrative_members_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "administrative_roles_name_unique" ON "administrative_roles" USING btree (lower(trim("name")));