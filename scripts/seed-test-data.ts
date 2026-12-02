import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '@/server/db/schema';
import { resolveDbSslOptions } from '../db-ssl.mjs';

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
  console.log('🌱 开始导入示例数据...\n');

  console.log('🏷️ 导入文章分类...');
  await db.delete(schema.posts);
  await db.delete(schema.postCategories);
  const categories = await db
    .insert(schema.postCategories)
    .values([
      { name: 'News', slug: 'news', sortOrder: 0 },
      { name: 'Insights', slug: 'insights', sortOrder: 1 },
    ])
    .returning({ id: schema.postCategories.id });
  console.log('  ✓ 2 个分类');

  console.log('📝 导入文章...');
  await db.insert(schema.posts).values(
    Array.from({ length: 12 }, (_, i) => ({
      slug: `sample-post-${i + 1}`,
      categoryId: categories[i % 2]?.id ?? null,
      title: `Sample Post ${i + 1}`,
      publishedAt: new Date(Date.UTC(2026, 0, 1 + i * 7)),
      content: `<p>This is the content of sample post ${i + 1}.</p>`,
      isPublished: i < 10,
    })),
  );
  console.log('  ✓ 12 篇文章（10 篇已发布）');

  console.log('📄 导入单页...');
  await db.delete(schema.pages);
  await db.insert(schema.pages).values({
    slug: 'about-us',
    title: 'About Us',
    content: '<p>This is a sample about page.</p>',
    isPublished: true,
  });
  console.log('  ✓ 1 个单页（/about-us）');

  console.log('📮 导入用户咨询...');
  await db.delete(schema.leads);
  await db.insert(schema.leads).values([
    {
      source: 'contact',
      status: 'new',
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      company: 'Example Inc.',
      message: 'Hello, I would like to know more about your services.',
    },
    {
      source: 'contact',
      status: 'following',
      firstName: 'John',
      lastName: 'Smith',
      email: 'john@example.com',
      phone: '+1 555 0100',
      message: 'Please contact me by phone.',
    },
  ]);
  console.log('  ✓ 2 条咨询');

  console.log('\n✅ 示例数据导入完成！');
}

seed()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('❌ 导入失败:', e);
    process.exit(1);
  });
