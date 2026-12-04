import { expect, type Page, test } from '@playwright/test';

// 需以 AUTH_METHOD=email-password 启动，并预先用 scripts/seed-admin.ts 创建该管理员
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

// 被限流（429）时按 X-Retry-After / Retry-After 等待后重试
async function signIn(page: Page) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await page.request.post('/api/auth/sign-in/email', {
      data: { email, password },
      headers: { origin: 'http://localhost:3000' },
    });
    if (res.status() !== 429) {
      expect(res.ok(), await res.text()).toBe(true);
      return;
    }
    const headers = res.headers();
    const retryAfter = Number(
      headers['x-retry-after'] ?? headers['retry-after'] ?? 10,
    );
    await page.waitForTimeout((retryAfter + 1) * 1000);
  }
  throw new Error('登录持续被限流');
}

async function trpcMutation<T>(page: Page, path: string, json: unknown) {
  const res = await page.request.post(`/api/trpc/${path}`, { data: json });
  expect(res.ok(), await res.text()).toBe(true);
  return ((await res.json()) as { result: { data: { json: T } } }).result.data
    .json;
}

test.describe('门户内容缓存', () => {
  test.skip(!email || !password, '未配置 E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');

  test('后台下线文章后门户详情页立即不可访问', async ({ page }) => {
    test.setTimeout(60_000);
    await signIn(page);
    const stamp = Date.now();
    const title = `E2E cache ${stamp}`;
    const slug = `e2e-cache-${stamp}`;
    const { id } = await trpcMutation<{ id: number }>(
      page,
      'posts.adminCreate',
      {
        json: {
          title,
          slug,
          publishedAt: new Date().toISOString(),
          isPublished: true,
        },
        meta: { values: { publishedAt: ['Date'] } },
      },
    );

    try {
      await page.goto(`/posts/${slug}`);
      await expect(
        page.getByRole('heading', { level: 1, name: title }),
      ).toBeVisible();

      await page.goto('/admin/posts');
      const row = page.getByRole('row').filter({ hasText: title });
      await row.getByRole('button', { name: /下\s*线/ }).click();
      await page.getByRole('button', { name: /确\s*定|OK/ }).click();
      await expect(row.getByText('草稿')).toBeVisible();

      await page.goto(`/posts/${slug}`);
      await expect(
        page.getByRole('heading', { level: 1, name: 'Page not found' }),
      ).toBeVisible();
    } finally {
      await trpcMutation(page, 'posts.adminDelete', { json: { id } });
    }
  });
});
