/**
 * 数据库迁移：drizzle 官方迁移器 + 会话级 advisory lock，多副本同时启动时串行执行。
 *
 * 本地：pnpm db:migrate
 * 容器：Dockerfile 打包为 migrate.mjs，启动时执行
 */

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { resolveDbSslOptions } from '../db-ssl.mjs';

const MIGRATIONS_FOLDER = './drizzle';
const MIGRATION_LOCK_KEY = 1734720002;

type JournalEntry = { tag: string; when: number };

const stripQuotes = (v: string | undefined) => v?.replace(/^["']|["']$/g, '');

// public.__drizzle_migrations 是自研迁移脚本的记录表（hash 列存迁移 tag）；
// drizzle 记录表为空时，按官方格式（sha256(sql), when）登记其中已执行的迁移
async function adoptLegacyMigrations(
  sql: postgres.Sql,
  entries: JournalEntry[],
) {
  const [legacy] = await sql<{ exists: boolean }[]>`
    SELECT to_regclass('public.__drizzle_migrations') IS NOT NULL AS exists
  `;
  if (!legacy?.exists) return;

  await sql`CREATE SCHEMA IF NOT EXISTS drizzle`;
  await sql`
    CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
      id SERIAL PRIMARY KEY,
      hash text NOT NULL,
      created_at bigint
    )
  `;
  const adopted = await sql.begin(async (tx) => {
    const [{ count } = { count: 0 }] = await tx<{ count: number }[]>`
      SELECT count(*)::int AS count FROM drizzle.__drizzle_migrations
    `;
    if (count > 0) return [];

    const applied = new Set(
      (
        await tx<
          { hash: string }[]
        >`SELECT hash FROM public.__drizzle_migrations`
      ).map((r) => r.hash),
    );
    const toAdopt = entries.filter((e) => applied.has(e.tag));
    for (const entry of toAdopt) {
      const content = readFileSync(join(MIGRATIONS_FOLDER, `${entry.tag}.sql`));
      const hash = createHash('sha256').update(content).digest('hex');
      await tx`
        INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
        VALUES (${hash}, ${entry.when})
      `;
    }
    return toAdopt;
  });
  if (adopted.length > 0) {
    console.log(`[migrate] Adopted ${adopted.length} legacy migration(s)`);
  }
}

async function main() {
  const url = stripQuotes(process.env.DATABASE_URL);
  if (!url) {
    console.log('[migrate] DATABASE_URL not set, skipping migrations');
    return;
  }
  const journalPath = join(MIGRATIONS_FOLDER, 'meta', '_journal.json');
  if (!existsSync(journalPath)) {
    console.log('[migrate] No migration journal found, skipping');
    return;
  }
  const journal = JSON.parse(readFileSync(journalPath, 'utf-8')) as {
    entries?: JournalEntry[];
  };

  // max: 1 让加锁、迁移事务、解锁落在同一连接上
  const sql = postgres(url, {
    max: 1,
    onnotice: () => {},
    ...resolveDbSslOptions({ url, mode: process.env.DATABASE_SSL }),
  });
  try {
    await sql`SELECT pg_advisory_lock(${MIGRATION_LOCK_KEY})`;
    try {
      await adoptLegacyMigrations(sql, journal.entries ?? []);
      await migrate(drizzle(sql), { migrationsFolder: MIGRATIONS_FOLDER });
      console.log('[migrate] Database is up to date');
    } finally {
      await sql`SELECT pg_advisory_unlock(${MIGRATION_LOCK_KEY})`;
    }
  } finally {
    await sql.end();
  }
}

main().catch((error) => {
  console.error('[migrate] Migration failed:', error);
  process.exit(1);
});
