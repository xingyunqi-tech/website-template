import { expect, test } from '@playwright/test';
import { email, password, signIn, trpcMutation } from './helpers';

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
      await row.getByRole('switch', { name: '下线' }).click();
      await expect(row.getByRole('switch', { name: '上线' })).toBeVisible();

      await page.goto(`/posts/${slug}`);
      await expect(
        page.getByRole('heading', { level: 1, name: '页面不存在' }),
      ).toBeVisible();
    } finally {
      await trpcMutation(page, 'posts.adminDelete', { json: { id } });
    }
  });
});
