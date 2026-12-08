import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '@/server/db/schema';
import { resolveDbSslOptions } from '../db-ssl.mjs';
import { ABOUT } from './content/about';
import { CATEGORIES, categoryRows } from './content/categories';
import { LEADS } from './content/leads';
import { POSTS } from './content/posts';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('错误: 缺少 DATABASE_URL 环境变量');
  process.exit(1);
}

const sslOptions = resolveDbSslOptions({
  url: databaseUrl,
  mode: process.env.DATABASE_SSL,
});
const conn = postgres(databaseUrl, sslOptions);
const db = drizzle(conn, { schema });

async function seed() {
  console.log('🌱 开始导入演示数据（会清空现有文章、分类、单页与咨询）...\n');

  console.log('🏷️ 导入文章分类...');
  await db.delete(schema.posts);
  await db.delete(schema.postCategories);
  const categories = await db
    .insert(schema.postCategories)
    .values(categoryRows())
    .returning({ id: schema.postCategories.id });
  console.log(`  ✓ ${CATEGORIES.length} 个分类`);

  console.log('📝 导入文章...');
  const categoryIdBySlug = new Map(
    CATEGORIES.map(({ slug }, i) => [slug, categories[i]?.id ?? null]),
  );
  await db.insert(schema.posts).values(
    POSTS.map((post) => ({
      slug: post.slug,
      categoryId: categoryIdBySlug.get(post.category) ?? null,
      title: post.zh.title,
      summary: post.zh.summary,
      content: post.zh.content,
      translations: { 'en-US': post.en },
      // 月份按 1–12 书写，Date.UTC 的月份从 0 开始。
      // 取 UTC 正午：页面按服务器本地时区显示日期，取零点会在西半球时区显示成前一天
      publishedAt: new Date(
        Date.UTC(post.date[0], post.date[1] - 1, post.date[2], 12),
      ),
      isPublished: post.published ?? true,
    })),
  );
  const count = (category: string) =>
    POSTS.filter((post) => post.category === category).length;
  console.log(
    `  ✓ ${count('news')} 篇公司动态、${count('insights')} 篇行业观察、${count('cases')} 篇案例`,
  );

  console.log('📄 导入单页...');
  await db.delete(schema.pages);
  await db.insert(schema.pages).values(ABOUT);
  console.log('  ✓ 1 个单页（/about-us）');

  console.log('📮 导入用户咨询...');
  await db.delete(schema.leads);
  await db
    .insert(schema.leads)
    .values(LEADS.map((lead) => ({ ...lead, source: 'contact' as const })));
  console.log(`  ✓ ${LEADS.length} 条咨询`);

  console.log('\n✅ 演示数据导入完成！');
}

seed()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('❌ 导入失败:', e);
    process.exit(1);
  });
