/**
 * 站点基础内容初始化：只新增或更新，不删除任何数据，可重复执行。
 *
 * - 确保存在「公司动态」「行业观察」「案例」三个文章分类
 * - 写入「关于我们」单页（/about-us）的中英文内容
 *
 * 本地用法：pnpm db:init-content
 *
 * 这里的文案是通用草稿，只做介绍，不含具体客户、数字与资质；
 * 上线前请在后台「页面」里按公司实际情况核对修改。
 */

import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '@/server/db/schema';
import { resolveDbSslOptions } from '../db-ssl.mjs';
import { ABOUT } from './content/about';
import { categoryRows } from './content/categories';

if (!process.env.DATABASE_URL) {
  console.error('错误: 缺少 DATABASE_URL 环境变量');
  process.exit(1);
}

const conn = postgres(
  process.env.DATABASE_URL,
  resolveDbSslOptions({
    url: process.env.DATABASE_URL,
    mode: process.env.DATABASE_SSL,
  }),
);
const db = drizzle(conn, { schema });

async function init() {
  console.log('🧱 初始化站点基础内容（只增改，不删除）...\n');

  for (const row of categoryRows()) {
    const [existing] = await db
      .select({ id: schema.postCategories.id })
      .from(schema.postCategories)
      .where(eq(schema.postCategories.slug, row.slug))
      .limit(1);
    if (existing) {
      console.log(`  · 分类已存在，保持不变：${row.name}（${row.slug}）`);
      continue;
    }
    await db.insert(schema.postCategories).values(row);
    console.log(`  ✓ 新增分类：${row.name}（${row.slug}）`);
  }

  const [page] = await db
    .select({ id: schema.pages.id })
    .from(schema.pages)
    .where(eq(schema.pages.slug, ABOUT.slug))
    .limit(1);
  if (page) {
    await db
      .update(schema.pages)
      .set(ABOUT)
      .where(eq(schema.pages.id, page.id));
    console.log('  ✓ 更新单页：关于我们（/about-us）');
  } else {
    await db.insert(schema.pages).values(ABOUT);
    console.log('  ✓ 新增单页：关于我们（/about-us）');
  }

  console.log('\n完成。页面数据有约一分钟缓存，稍后刷新即可看到。');
  await conn.end();
}

init().catch(async (err) => {
  console.error('初始化失败:', err);
  await conn.end();
  process.exit(1);
});
