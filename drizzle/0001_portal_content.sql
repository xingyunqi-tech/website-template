CREATE TABLE "app_page" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(200) NOT NULL,
	"title" varchar(512) NOT NULL,
	"summary" varchar(512),
	"content" text,
	"is_published" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "app_post_category" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(64) NOT NULL,
	"slug" varchar(200) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app_post" ADD COLUMN "slug" varchar(200);--> statement-breakpoint
UPDATE "app_post" SET "slug" = 'post-' || "id" WHERE "slug" IS NULL;--> statement-breakpoint
ALTER TABLE "app_post" ALTER COLUMN "slug" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "app_post" ADD COLUMN "category_id" integer;--> statement-breakpoint
CREATE UNIQUE INDEX "page_slug_idx" ON "app_page" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "post_category_slug_idx" ON "app_post_category" USING btree ("slug");--> statement-breakpoint
ALTER TABLE "app_post" ADD CONSTRAINT "app_post_category_id_app_post_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."app_post_category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "post_slug_idx" ON "app_post" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "post_category_id_idx" ON "app_post" USING btree ("category_id");