import { makeSignature } from 'better-auth/crypto';
import { eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { GET as trpcRoute } from '@/app/api/trpc/[trpc]/route';
import { POST as uploadRoute } from '@/app/api/upload/route';
import { auth } from '@/server/better-auth';
import { getSession } from '@/server/better-auth/server';
import { db } from '@/server/db';
import { session } from '@/server/db/schema';
import { ADMIN, ensureAdminUser, hasDb } from './helpers';

const requestHeaders = vi.hoisted(() => ({ current: new Headers() }));
vi.mock('next/headers', () => ({
  headers: async () => requestHeaders.current,
}));

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** 建一个还剩 40 分钟到期的会话，返回对应的请求头 */
async function agedSession() {
  const { internalAdapter, authCookies, secret } = await auth.$context;
  const { token } = await internalAdapter.createSession(ADMIN.id);
  await db
    .update(session)
    .set({ expiresAt: new Date(Date.now() + 40 * MINUTE) })
    .where(eq(session.token, token));
  const value = `${token}.${await makeSignature(token, secret)}`;
  const { name } = authCookies.sessionToken;
  return {
    token,
    headers: new Headers({ cookie: `${name}=${encodeURIComponent(value)}` }),
  };
}

async function remainingMs(token: string) {
  const [row] = await db
    .select({ expiresAt: session.expiresAt })
    .from(session)
    .where(eq(session.token, token));
  return (row?.expiresAt.getTime() ?? 0) - Date.now();
}

describe.skipIf(!hasDb)('会话续期', () => {
  beforeAll(ensureAdminUser);

  it('后台接口续期时，响应带上新的会话 Cookie', async () => {
    const { token, headers } = await agedSession();
    const res = await trpcRoute(
      new NextRequest('http://test.local/api/trpc/overview.get', { headers }),
    );

    expect(res.status).toBe(200);
    expect(res.headers.getSetCookie()).toEqual([
      expect.stringMatching(/session_token=.+Max-Age=3600/),
    ]);
    expect(await remainingMs(token)).toBeGreaterThan(HOUR - MINUTE);
  });

  it('上传接口续期时，失败响应也带上新的会话 Cookie', async () => {
    const { headers } = await agedSession();
    const res = await uploadRoute(
      new Request('http://test.local/api/upload', {
        method: 'POST',
        headers,
        body: new FormData(),
      }),
    );

    expect(res.status).toBe(400);
    expect(res.headers.getSetCookie()).toEqual([
      expect.stringMatching(/session_token=.+Max-Age=3600/),
    ]);
  });

  it('页面渲染只读取会话，不改动过期时间', async () => {
    const { token, headers } = await agedSession();
    requestHeaders.current = headers;

    expect((await getSession())?.user.email).toBe(ADMIN.email);
    expect(await remainingMs(token)).toBeLessThanOrEqual(40 * MINUTE);
  });

  it('未登录访问后台接口返回 401 与可读的提示', async () => {
    const res = await trpcRoute(
      new NextRequest('http://test.local/api/trpc/overview.get'),
    );
    const body = (await res.json()) as { error: { json: { message: string } } };

    expect(res.status).toBe(401);
    expect(body.error.json.message).toBe('登录已过期，请在新标签页登录后重试');
  });
});
