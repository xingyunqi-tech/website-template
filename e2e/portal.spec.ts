import { expect, test } from '@playwright/test';

test.describe('门户', () => {
  test('首页渲染 Hero 并可通过导航进入各页面', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const nav = page.getByRole('banner').getByRole('navigation');
    await nav.getByRole('link', { name: '动态', exact: true }).click();
    await expect(page).toHaveURL(/\/posts$/);
    await expect(
      page.getByRole('heading', { level: 1, name: '新闻动态' }),
    ).toBeVisible();

    await nav.getByRole('link', { name: '联系', exact: true }).click();
    await expect(page).toHaveURL(/\/contact$/);
  });

  test('内容较少时页脚贴在视口底部', async ({ page }) => {
    await page.goto('/posts?page=1');
    const viewport = page.viewportSize();
    const box = await page.locator('#site-footer').boundingBox();
    expect(viewport && box).toBeTruthy();
    if (viewport && box) {
      expect(box.y + box.height).toBeGreaterThanOrEqual(viewport.height - 1);
    }
  });

  test('文章列表页码非法时返回 404', async ({ page }) => {
    const res = await page.goto('/posts?page=abc');
    expect(res?.status()).toBe(404);
  });

  test('不存在的地址返回带门户导航与页脚的 404 页', async ({ page }) => {
    const res = await page.goto('/no-such-page/deep');
    expect(res?.status()).toBe(404);
    await expect(
      page.getByRole('heading', { level: 1, name: '页面不存在' }),
    ).toBeVisible();
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.locator('#site-footer')).toBeVisible();
  });

  test('导航右侧按钮在其目标页隐藏', async ({ page }) => {
    const cta = page.getByRole('banner').getByRole('link', {
      name: '获取报价',
    });
    await page.goto('/');
    await expect(cta).toBeVisible();
    await page.goto('/contact');
    await expect(cta).toHaveCount(0);
  });

  test('英文站在 /en 下，界面为英文并可切回中文', async ({ page }) => {
    await page.goto('/en/contact');
    await expect(page.locator('.portal-root')).toHaveAttribute('lang', 'en');
    await expect(
      page.getByRole('button', { name: /Send message/ }),
    ).toBeVisible();
    const nav = page.getByRole('banner').getByRole('navigation');
    await expect(
      nav.getByRole('link', { name: 'News', exact: true }),
    ).toHaveAttribute('href', '/en/posts');
    await page
      .getByRole('banner')
      .getByRole('link', { name: '中文', exact: true })
      .click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(
      page.locator('.portal-root').filter({ visible: true }),
    ).toHaveAttribute('lang', 'zh-CN');
  });

  test('切换语言保留筛选参数，非法地址的 404 也跟随语言', async ({ page }) => {
    await page.goto('/posts?page=1');
    await page
      .getByRole('banner')
      .getByRole('link', { name: 'English', exact: true })
      .click();
    await expect(page).toHaveURL(/\/en\/posts\?page=1$/);

    const res = await page.goto('/en/posts?page=abc');
    expect(res?.status()).toBe(404);
    await expect(page.getByText('Page not found')).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Back to home' }),
    ).toHaveAttribute('href', '/en');
  });

  test('带默认语言前缀的地址重定向到不带前缀的规范地址', async ({ page }) => {
    await page.goto('/zh/contact');
    await expect(page).toHaveURL(/\/contact$/);
    expect(new URL(page.url()).pathname).toBe('/contact');
  });

  test('联系表单提交空表单时提示必填项', async ({ page }) => {
    await page.goto('/contact');
    await page.getByRole('button', { name: /提交/ }).click();
    await expect(page.getByText('此项为必填。')).toHaveCount(4);
    await page.locator('#contact-email').fill('bad');
    await page.getByRole('button', { name: /提交/ }).click();
    await expect(page.getByText('请输入有效的邮箱地址。')).toBeVisible();
  });

  test('服务端拒绝邮箱时，在邮箱字段下按页面语言提示', async ({ page }) => {
    await page.goto('/en/contact');
    await page.locator('#contact-firstName').fill('Ada');
    await page.locator('#contact-lastName').fill('Lovelace');
    await page.locator('#contact-email').fill('a@b.c');
    await page.locator('#contact-message').fill('Hello');
    await page.getByRole('button', { name: /Send message/ }).click();
    await expect(
      page.getByText('Please enter a valid email address.'),
    ).toBeVisible();
    await expect(page.locator('form')).not.toContainText('invalid_format');
  });

  test('提交过于频繁时按页面语言提示', async ({ page }) => {
    await page.route('**/api/trpc/leads.submitContact*', (route) =>
      route.fulfill({
        status: 429,
        json: [
          {
            error: {
              json: {
                message: '请求过于频繁，请 30 秒后重试',
                code: -32029,
                data: { code: 'TOO_MANY_REQUESTS', httpStatus: 429 },
              },
            },
          },
        ],
      }),
    );
    await page.goto('/en/contact');
    await page.locator('#contact-firstName').fill('Ada');
    await page.locator('#contact-lastName').fill('Lovelace');
    await page.locator('#contact-email').fill('ada@example.com');
    await page.locator('#contact-message').fill('Hello');
    await page.getByRole('button', { name: /Send message/ }).click();
    await expect(
      page.getByText('Too many submissions. Please try again later.'),
    ).toBeVisible();
  });
});
