import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '@/server/db/schema';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('错误: 缺少 DATABASE_URL 环境变量');
  process.exit(1);
}

// 与 src/server/db/index.ts 保持一致的 SSL 行为：
// 非生产环境（本地 Postgres 默认不开 SSL）关闭 SSL，生产环境（RDS 强制 SSL）不强制校验 CA
const ssl =
  process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false;
const conn = postgres(databaseUrl, { ssl });
const db = drizzle(conn, { schema });

async function seed() {
  console.log('🌱 开始导入示例数据...\n');

  console.log('📝 导入文章...');
  await db.delete(schema.posts);
  await db.insert(schema.posts).values(
    Array.from({ length: 12 }, (_, i) => ({
      title: `Sample Post ${i + 1}`,
      publishedAt: new Date(Date.UTC(2026, 0, 1 + i * 7)),
      content: `<p>This is the content of sample post ${i + 1}.</p>`,
      isPublished: i < 10,
    })),
  );
  console.log('  ✓ 12 篇文章（10 篇已发布）');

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
