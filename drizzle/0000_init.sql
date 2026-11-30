CREATE TABLE "app_admin_audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"user_email" text,
	"action" text NOT NULL,
	"input" jsonb,
	"result" text NOT NULL,
	"error_message" text,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_system_config" (
	"key" varchar(256) PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"description" text,
	"updatedAt" timestamp with time zone NOT NULL,
	"createdAt" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"email_verified" boolean DEFAULT false,
	"image" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp,
	"updated_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "app_lead" (
	"id" serial PRIMARY KEY NOT NULL,
	"source" varchar(32) NOT NULL,
	"status" varchar(32) DEFAULT 'new' NOT NULL,
	"first_name" varchar(128) NOT NULL,
	"last_name" varchar(128) NOT NULL,
	"email" varchar(512) NOT NULL,
	"company" varchar(256),
	"job_title" varchar(256),
	"phone" varchar(64),
	"message" text,
	"ip" text,
	"email_send_status" varchar(16) DEFAULT 'pending' NOT NULL,
	"email_error" text,
	"email_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_post" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" varchar(512) NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	"content" text,
	"cover_image" text,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "app_user_profile" (
	"user_id" text PRIMARY KEY NOT NULL,
	"display_name" varchar(256),
	"avatar" text,
	"bio" text,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "app_admin_audit_log" ADD CONSTRAINT "app_admin_audit_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_user_profile" ADD CONSTRAINT "app_user_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_log_created_at_idx" ON "app_admin_audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_log_action_idx" ON "app_admin_audit_log" USING btree ("action");--> statement-breakpoint
CREATE INDEX "audit_log_user_email_idx" ON "app_admin_audit_log" USING btree ("user_email");--> statement-breakpoint
CREATE INDEX "lead_source_idx" ON "app_lead" USING btree ("source");--> statement-breakpoint
CREATE INDEX "lead_status_idx" ON "app_lead" USING btree ("status");--> statement-breakpoint
CREATE INDEX "lead_created_at_idx" ON "app_lead" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "lead_email_send_status_idx" ON "app_lead" USING btree ("email_send_status");--> statement-breakpoint
CREATE INDEX "post_published_at_idx" ON "app_post" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "post_is_published_idx" ON "app_post" USING btree ("is_published");