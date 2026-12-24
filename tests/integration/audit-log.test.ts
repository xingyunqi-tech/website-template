import { TRPCError } from '@trpc/server';
import { desc, eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  adminProcedure,
  createCallerFactory,
  createTRPCRouter,
} from '@/server/api/trpc';
import { db } from '@/server/db';
import { adminAuditLog } from '@/server/db/schema';
import {
  ADMIN,
  callerFor,
  ensureAdminUser,
  hasDb,
  makeSession,
} from './helpers';

const RUN = `audit-${Date.now()}`;

const probe = createCallerFactory(
  createTRPCRouter({
    [`${RUN}-ok`]: adminProcedure.mutation(() => 'done'),
    [`${RUN}-conflict`]: adminProcedure.mutation(() => {
      throw new TRPCError({ code: 'CONFLICT', message: '别名已存在' });
    }),
    [`${RUN}-crash`]: adminProcedure.mutation(() => {
      throw new Error('Failed query: update "t"\nparams: secret');
    }),
  }),
)({ db, session: makeSession(ADMIN), headers: new Headers() });

// 日志在响应之后异步写入，轮询等待落库
const lastLog = (action: string) =>
  vi.waitFor(async () => {
    const [row] = await db
      .select()
      .from(adminAuditLog)
      .where(eq(adminAuditLog.action, action))
      .orderBy(desc(adminAuditLog.id))
      .limit(1);
    if (!row) throw new Error(`no audit log for ${action}`);
    return row;
  });

describe.skipIf(!hasDb)('审计日志', () => {
  beforeAll(ensureAdminUser);

  it('操作成功记为 success', async () => {
    await expect(probe[`${RUN}-ok`]?.()).resolves.toBe('done');
    expect(await lastLog(`${RUN}-ok`)).toMatchObject({
      result: 'success',
      errorMessage: null,
      userEmail: ADMIN.email,
    });
  });

  it('业务错误记为 error 并保留原因，错误照常返回给调用方', async () => {
    await expect(probe[`${RUN}-conflict`]?.()).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(await lastLog(`${RUN}-conflict`)).toMatchObject({
      result: 'error',
      errorMessage: '别名已存在',
    });
  });

  it('未捕获异常记为 error，不写入 SQL 与参数', async () => {
    await expect(probe[`${RUN}-crash`]?.()).rejects.toThrow();
    expect(await lastLog(`${RUN}-crash`)).toMatchObject({
      result: 'error',
      errorMessage: 'Internal server error',
    });
  });

  it('入参校验失败记为 error，原因按「字段：原因」列出', async () => {
    const slug = `${RUN} 非法别名`;
    await expect(
      callerFor(ADMIN).posts.adminCreate({
        title: '',
        slug,
        publishedAt: new Date(),
      }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });

    const row = await vi.waitFor(async () => {
      const rows = await db
        .select()
        .from(adminAuditLog)
        .where(eq(adminAuditLog.action, 'posts.adminCreate'))
        .orderBy(desc(adminAuditLog.id))
        .limit(20);
      const match = rows.find(
        (r) => (r.input as { slug?: string } | null)?.slug === slug,
      );
      if (!match) throw new Error('no audit log for the rejected input');
      return match;
    });
    expect(row.result).toBe('error');
    expect(row.errorMessage).toMatch(/^title：.+\nslug：.+$/);
  });
});
