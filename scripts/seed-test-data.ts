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
      {
        name: '公司动态',
        translations: { 'en-US': { name: 'News' } },
        slug: 'news',
        sortOrder: 0,
      },
      {
        name: '行业观察',
        translations: { 'en-US': { name: 'Insights' } },
        slug: 'insights',
        sortOrder: 1,
      },
      {
        name: '案例',
        translations: { 'en-US': { name: 'Cases' } },
        slug: 'cases',
        sortOrder: 2,
      },
    ])
    .returning({ id: schema.postCategories.id });
  console.log('  ✓ 3 个分类');

  console.log('📝 导入文章...');
  await db.insert(schema.posts).values(
    Array.from({ length: 12 }, (_, i) => ({
      slug: `sample-post-${i + 1}`,
      categoryId: categories[i % 2]?.id ?? null,
      title: `示例文章 ${i + 1}`,
      // 奇数篇带英文版，偶数篇留空以演示英文站回退默认语言
      translations:
        i % 2 === 0
          ? {
              'en-US': {
                title: `Sample Post ${i + 1}`,
                content: `<p>This is the content of sample post ${i + 1}.</p>`,
              },
            }
          : null,
      publishedAt: new Date(Date.UTC(2026, 0, 1 + i * 7)),
      content: `<p>这是示例文章 ${i + 1} 的正文。</p>`,
      isPublished: i < 10,
    })),
  );
  // 案例页（/cases）展示「案例」分类下的文章
  await db.insert(schema.posts).values(
    Array.from({ length: 5 }, (_, i) => ({
      slug: `sample-case-${i + 1}`,
      categoryId: categories[2]?.id ?? null,
      title: `示例案例 ${i + 1}`,
      summary: '这里写品类、路线与一句话成果。',
      translations: {
        'en-US': {
          title: `Sample Case ${i + 1}`,
          summary: 'Product, route and a one-line result go here.',
        },
      },
      publishedAt: new Date(Date.UTC(2026, 3, 1 + i * 5)),
      content: `<p>这是示例案例 ${i + 1} 的正文。</p>`,
      isPublished: true,
    })),
  );
  console.log('  ✓ 12 篇文章（10 篇已发布）、5 篇案例');

  console.log('📄 导入单页...');
  await db.delete(schema.pages);
  await db.insert(schema.pages).values({
    slug: 'about-us',
    title: '关于我们',
    content: '<p>这是示例的关于页面。</p>',
    translations: {
      'en-US': {
        title: 'About Us',
        content: '<p>This is a sample about page.</p>',
      },
    },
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
