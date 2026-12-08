import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { posts } from '@/server/db/schema';
import { ADMIN, callerFor, ensureAdminUser, hasDb, VISITOR } from './helpers';

describe.skipIf(!hasDb)('admin 过程的访问控制', () => {
  beforeAll(ensureAdminUser);

  const adminQueries = [
    [
      'posts.adminList',
      (c: ReturnType<typeof callerFor>) => c.posts.adminList(),
    ],
    [
      'leads.adminList',
      (c: ReturnType<typeof callerFor>) => c.leads.adminList({}),
    ],
    ['overview.get', (c: ReturnType<typeof callerFor>) => c.overview.get()],
    [
      'page.getFrontendConfig',
      (c: ReturnType<typeof callerFor>) => c.page.getFrontendConfig(),
    ],
  ] as const;

  it.each(adminQueries)('%s：未登录返回 UNAUTHORIZED', async (_, call) => {
    await expect(call(callerFor(null))).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });

  it.each(adminQueries)('%s：非白名单用户返回 FORBIDDEN', async (_, call) => {
    await expect(call(callerFor(VISITOR))).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it.each(adminQueries)('%s：管理员可访问', async (_, call) => {
    await expect(call(callerFor(ADMIN))).resolves.toBeDefined();
  });

  it('非白名单用户调用 admin mutation 被拒绝且不落库', async () => {
    const title = `forbidden-${Date.now()}`;
    const err = await callerFor(VISITOR)
      .posts.adminCreate({ title, publishedAt: new Date() })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TRPCError);
    expect((err as TRPCError).code).toBe('FORBIDDEN');
    expect(await db.$count(posts, eq(posts.title, title))).toBe(0);
  });
});
