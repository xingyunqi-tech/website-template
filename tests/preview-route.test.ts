import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as exitPreview } from '@/app/api/preview/exit/route';
import { GET as preview } from '@/app/api/preview/route';

const { draft, getSession } = vi.hoisted(() => ({
  draft: { enable: vi.fn(), disable: vi.fn() },
  getSession: vi.fn(),
}));
vi.mock('next/headers', () => ({ draftMode: async () => draft }));
vi.mock('@/server/better-auth/server', () => ({ getSession }));

// 容器内 request.url 的 host 是监听地址，不是访客访问的域名
const request = (path: string) => new Request(`http://0.0.0.0:3000${path}`);

// redirect() 以抛错的方式中断，digest 形如 NEXT_REDIRECT;replace;<地址>;307;
async function redirectTarget(run: Promise<unknown>) {
  const error = await run.then(
    () => undefined,
    (e: { digest?: string }) => e,
  );
  return error?.digest?.split(';')[2];
}

beforeEach(() => {
  vi.clearAllMocks();
  getSession.mockResolvedValue({ user: { email: 'admin@test.local' } });
});

describe('GET /api/preview', () => {
  it.each([
    ['post', '/posts/company-news'],
    ['page', '/company-news'],
  ])('%s：开启草稿模式并跳到站内相对路径', async (type, target) => {
    const run = preview(request(`/api/preview?type=${type}&slug=company-news`));
    expect(await redirectTarget(run)).toBe(target);
    expect(draft.enable).toHaveBeenCalledOnce();
  });

  it('非管理员返回 403，不开启草稿模式', async () => {
    getSession.mockResolvedValue({ user: { email: 'visitor@test.local' } });
    const res = await preview(request('/api/preview?type=post&slug=a'));
    expect(res.status).toBe(403);
    expect(draft.enable).not.toHaveBeenCalled();
  });

  it('参数非法返回 400，不开启草稿模式', async () => {
    const res = await preview(request('/api/preview?type=post&slug=../a'));
    expect(res.status).toBe(400);
    expect(draft.enable).not.toHaveBeenCalled();
  });
});

describe('GET /api/preview/exit', () => {
  it.each([
    ['?redirect=/en/posts/a', '/en/posts/a'],
    ['', '/'],
    [`?redirect=${encodeURIComponent('//evil.example')}`, '/'],
  ])('%s 跳到 %s', async (query, target) => {
    const run = exitPreview(request(`/api/preview/exit${query}`));
    expect(await redirectTarget(run)).toBe(target);
    expect(draft.disable).toHaveBeenCalledOnce();
  });
});
