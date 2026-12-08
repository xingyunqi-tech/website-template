ALTER TABLE "app_page" ADD COLUMN "translations" jsonb;--> statement-breakpoint
ALTER TABLE "app_post_category" ADD COLUMN "translations" jsonb;--> statement-breakpoint
ALTER TABLE "app_post" ADD COLUMN "translations" jsonb;--> statement-breakpoint
-- 清理开发期的过渡列：早先一版把英文内容存成 *_en 列，只在本地库存在过，从未发布。
-- 用 IF EXISTS，全新的库上是空操作。
ALTER TABLE "app_post" DROP COLUMN IF EXISTS "title_en", DROP COLUMN IF EXISTS "summary_en", DROP COLUMN IF EXISTS "content_en";--> statement-breakpoint
ALTER TABLE "app_page" DROP COLUMN IF EXISTS "title_en", DROP COLUMN IF EXISTS "summary_en", DROP COLUMN IF EXISTS "content_en";--> statement-breakpoint
ALTER TABLE "app_post_category" DROP COLUMN IF EXISTS "name_en";
