import { expect, type Locator, type Page, test } from '@playwright/test';
import { email, password, signIn, trpcMutation } from './helpers';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

async function createPost(page: Page, title: string, slug: string) {
  const { id } = await trpcMutation<{ id: number }>(page, 'posts.adminCreate', {
    json: { title, slug, publishedAt: new Date().toISOString() },
    meta: { values: { publishedAt: ['Date'] } },
  });
  return id;
}

const editRow = (page: Page, text: string) =>
  page
    .getByRole('row')
    .filter({ hasText: text })
    .getByRole('button', { name: /编\s*辑/ })
    .click();

const discardDialog = (page: Page) =>
  page.getByRole('dialog').filter({ hasText: '放弃未保存的修改？' });

test.describe('后台编辑器', () => {
  test.skip(!email || !password, '未配置 E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');

  let stamp: string;
  let ids: number[];

  test.beforeEach(async ({ page }, info) => {
    await signIn(page);
    stamp = `${Date.now()}-${info.workerIndex}`;
    ids = [
      await createPost(page, `编辑甲 ${stamp}`, `editor-a-${stamp}`),
      await createPost(page, `编辑乙 ${stamp}`, `editor-b-${stamp}`),
    ];
    await page.goto('/admin/posts');
    await page.getByPlaceholder('搜索标题').fill(stamp);
    await page.getByPlaceholder('搜索标题').press('Enter');
  });

  test.afterEach(async ({ page }) => {
    for (const id of ids) {
      await trpcMutation(page, 'posts.adminDelete', { json: { id } });
    }
  });

  test('先后打开两篇文章，表单显示各自的内容', async ({ page }) => {
    const title = page.locator('#title');
    const slug = page.locator('#slug');
    await editRow(page, '编辑甲');
    await expect(title).toHaveValue(`编辑甲 ${stamp}`);
    await page.keyboard.press('Escape');
    await expect(title).toHaveCount(0);

    await editRow(page, '编辑乙');
    await expect(title).toHaveValue(`编辑乙 ${stamp}`);
    await expect(slug).toHaveValue(`editor-b-${stamp}`);
  });

  test('有未保存的修改时，按 Esc 先确认再关闭', async ({ page }) => {
    const title = page.locator('#title');
    await editRow(page, '编辑甲');
    await title.fill('改过的标题');
    await page.keyboard.press('Escape');
    await discardDialog(page).getByRole('button', { name: '继续编辑' }).click();
    await expect(discardDialog(page)).toHaveCount(0);
    await expect(title).toHaveValue('改过的标题');

    await page.keyboard.press('Escape');
    await discardDialog(page).getByRole('button', { name: '放弃修改' }).click();
    await expect(title).toHaveCount(0);

    await editRow(page, '编辑甲');
    await expect(title).toHaveValue(`编辑甲 ${stamp}`);
  });

  test('封面上传完成前不能保存', async ({ page }) => {
    let finish = () => {};
    const uploaded = new Promise<void>((resolve) => {
      finish = resolve;
    });
    await page.route('**/api/upload*', async (route) => {
      await uploaded;
      await route.fulfill({ json: { url: '/uploads/portal/e2e.png' } });
    });

    await editRow(page, '编辑甲');
    const drawer = page.getByRole('dialog');
    await drawer
      .locator('.ant-upload input[type="file"]')
      .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
    await expect(
      drawer.getByRole('button', { name: '上传中…', exact: true }),
    ).toBeDisabled();

    finish();
    const save = drawer.getByRole('button', { name: /保\s*存/ });
    await expect(save).toBeEnabled();
    await expect(drawer.getByAltText('preview')).toHaveAttribute(
      'src',
      '/uploads/portal/e2e.png',
    );
  });
});

test.describe('文章列表', () => {
  test.skip(!email || !password, '未配置 E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');

  const PAGE_SIZE = 20;
  let ids: number[] = [];
  let createdCategory: number | undefined;
  let stamp: string;

  test.beforeEach(async ({ page }, info) => {
    await signIn(page);
    stamp = `${Date.now()}-${info.workerIndex}`;
    ids = [];
    for (let i = 0; i <= PAGE_SIZE; i++) {
      ids.push(
        await createPost(page, `列表 ${stamp} ${i}`, `list-${stamp}-${i}`),
      );
    }
  });

  test.afterEach(async ({ page }) => {
    for (const id of ids) {
      const res = await page.request.post('/api/trpc/posts.adminDelete', {
        data: { json: { id } },
      });
      // 用例里已经删掉的返回 404
      expect([200, 404]).toContain(res.status());
    }
    if (createdCategory !== undefined) {
      await trpcMutation(page, 'postCategories.adminDelete', {
        json: { id: createdCategory },
      });
      createdCategory = undefined;
    }
  });

  test('删掉末页最后一条后显示前一页', async ({ page }) => {
    await page.goto('/admin/posts');
    await page.getByPlaceholder(/搜索/).fill(stamp);
    await page.getByPlaceholder(/搜索/).press('Enter');
    const rows = page.getByRole('row').filter({ hasText: stamp });
    await expect(rows).toHaveCount(PAGE_SIZE);
    await page.getByRole('listitem', { name: '2', exact: true }).click();
    await expect(rows).toHaveCount(1);

    await rows.getByRole('button', { name: /删\s*除/ }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /删\s*除|确\s*定/ })
      .click();
    await expect(rows).toHaveCount(PAGE_SIZE);
    const secondPage = page.getByRole('listitem', { name: '2', exact: true });
    await expect(secondPage).toHaveCount(0);

    // 内容再次超过一页时，第二页可以打开
    ids.push(await createPost(page, `列表 ${stamp} 新`, `list-${stamp}-new`));
    await rows.first().getByRole('switch').click();
    await secondPage.click();
    await expect(rows).toHaveCount(1);
  });

  test('在第二页切换到案例时，从第一页开始', async ({ page }) => {
    // 案例视图依赖 cases 分类；数据库里没有时由用例创建并清理
    const res = await page.request.get('/api/trpc/postCategories.list');
    const body = (await res.json()) as {
      result: { data: { json: { slug: string }[] } };
    };
    if (!body.result.data.json.some((c) => c.slug === 'cases')) {
      const { id } = await trpcMutation<{ id: number }>(
        page,
        'postCategories.adminCreate',
        { json: { name: '案例', slug: 'cases', sortOrder: 0 } },
      );
      createdCategory = id;
    }
    await page.goto('/admin/posts');
    await page.getByRole('listitem', { name: '2', exact: true }).click();
    await expect(
      page.getByRole('listitem', { name: '2', exact: true }),
    ).toHaveClass(/ant-pagination-item-active/);
    const request = page.waitForRequest(
      (req) =>
        req.url().includes('posts.adminList') &&
        decodeURIComponent(req.url()).includes('"categoryId"'),
    );
    await page.getByRole('menuitem', { name: '案例' }).click();
    await expect(page).toHaveURL(/view=cases/);
    expect(decodeURIComponent((await request).url())).toContain('"page":1');
  });
});

test.describe('文章分类', () => {
  test.skip(!email || !password, '未配置 E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');

  test('先后打开两个分类，表单显示各自的内容', async ({ page }, info) => {
    await signIn(page);
    const stamp = `${Date.now()}-${info.workerIndex}`;
    const items = ['a', 'b'].map((key) => ({
      name: `分类 ${key} ${stamp}`,
      slug: `category-${key}-${stamp}`,
    }));
    const ids: number[] = [];
    try {
      for (const item of items) {
        const { id } = await trpcMutation<{ id: number }>(
          page,
          'postCategories.adminCreate',
          { json: { ...item, sortOrder: 0 } },
        );
        ids.push(id);
      }
      await page.goto('/admin/post-categories');
      for (const item of items) {
        // 可拖拽的行带有拖拽角色，不是 row
        await page
          .locator('tbody tr')
          .filter({ hasText: item.name })
          .getByRole('button', { name: /编\s*辑/ })
          .click();
        await expect(page.locator('#name')).toHaveValue(item.name);
        await expect(page.locator('#slug')).toHaveValue(item.slug);
        await page.keyboard.press('Escape');
        await expect(page.locator('#name')).toHaveCount(0);
      }
    } finally {
      for (const id of ids) {
        await trpcMutation(page, 'postCategories.adminDelete', {
          json: { id },
        });
      }
    }
  });
});

interface StoredConfig {
  value: { seo?: Record<string, unknown> };
  updatedAt: string | null;
}

test.describe('门户设置', () => {
  test.skip(!email || !password, '未配置 E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD');
  // 各用例改的是同一份配置，依次执行
  test.describe.configure({ mode: 'default' });

  let original: StoredConfig['value'];

  const read = async (page: Page) => {
    const res = await page.request.get('/api/trpc/page.getFrontendConfig');
    const body = (await res.json()) as {
      result: { data: { json: StoredConfig } };
    };
    return body.result.data.json;
  };

  /** 模拟其他管理员修改 SEO 配置并保存 */
  const saveSeo = async (page: Page, seo: Record<string, unknown>) => {
    const { value, updatedAt } = await read(page);
    await trpcMutation(page, 'page.saveFrontendConfig', {
      json: {
        value: { ...value, seo: { ...value.seo, ...seo } },
        expectedUpdatedAt: updatedAt,
      },
    });
  };

  const titleInput = (page: Page) =>
    page.locator('#setting-seo').getByRole('textbox').first();
  const save = (page: Page) =>
    page.getByRole('button', { name: '保存配置' }).click();

  /** 水合完成前选择文件不会触发上传，重试到开始上传为止 */
  const startUpload = (page: Page, item: Locator) =>
    expect(async () => {
      await item
        .locator('input[type=file]')
        .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
      await expect(page.getByRole('button', { name: '上传中…' })).toBeVisible({
        timeout: 1_000,
      });
    }).toPass();

  test.beforeEach(async ({ page }) => {
    await signIn(page);
    original = (await read(page)).value;
  });

  test.afterEach(async ({ page }) => {
    const { updatedAt } = await read(page);
    await trpcMutation(page, 'page.saveFrontendConfig', {
      json: { value: original, expectedUpdatedAt: updatedAt },
    });
  });

  test('其他管理员先保存时，草稿保留并合并对方的修改', async ({ page }) => {
    await page.goto('/admin/setting');
    await titleInput(page).fill('我的标题');
    await expect(page.getByText('有未保存的修改')).toBeVisible();
    await saveSeo(page, { ogImage: '/uploads/portal/other.png' });

    await save(page);
    await expect(
      page.getByText('其他管理员更新了配置，已合并到你的草稿'),
    ).toBeVisible();
    await expect(titleInput(page)).toHaveValue('我的标题');

    await save(page);
    await expect(page.getByText('配置已保存')).toBeVisible();
    await expect(page.getByText('有未保存的修改')).toHaveCount(0);
    expect((await read(page)).value.seo).toMatchObject({
      defaultTitle: { 'zh-CN': '我的标题' },
      ogImage: '/uploads/portal/other.png',
    });
  });

  test('图片上传期间修改同一区块，上传完成后修改仍在', async ({ page }) => {
    let finishUpload = () => {};
    const uploaded = new Promise<void>((resolve) => {
      finishUpload = resolve;
    });
    await page.route('**/api/upload*', async (route) => {
      await uploaded;
      await route.fulfill({ json: { url: '/uploads/portal/e2e.png' } });
    });
    await page.goto('/admin/setting');
    const section = page.locator('#setting-business');
    const items = section.locator('.ant-card .ant-card');
    const first = items.first();
    const second = items.nth(1);

    await startUpload(page, first);
    await first.getByRole('textbox').first().fill('第一项标题');
    await second.getByRole('textbox').first().fill('第二项标题');
    const remove = first.getByRole('button', { name: 'delete' }).first();
    await expect(remove).toBeDisabled();
    await expect(page.getByRole('radio', { name: '代码模式' })).toBeDisabled();
    await expect(page.getByRole('button', { name: '恢复默认' })).toBeDisabled();

    finishUpload();
    await expect(first.getByAltText('preview')).toHaveAttribute(
      'src',
      '/uploads/portal/e2e.png',
    );
    await expect(first.getByRole('textbox').first()).toHaveValue('第一项标题');
    await expect(second.getByRole('textbox').first()).toHaveValue('第二项标题');
    await expect(remove).toBeEnabled();
  });

  test('图片上传期间其他管理员保存，上传完成后再合并', async ({ page }) => {
    let finishUpload = () => {};
    const uploaded = new Promise<void>((resolve) => {
      finishUpload = resolve;
    });
    await page.route('**/api/upload*', async (route) => {
      await uploaded;
      await route.fulfill({ json: { url: '/uploads/portal/e2e.png' } });
    });
    await page.clock.install();
    await page.goto('/admin/setting');
    const merged = page.getByText('其他管理员更新了配置，已合并到你的草稿');
    const item = page
      .locator('#setting-business')
      .locator('.ant-card .ant-card')
      .first();
    await startUpload(page, item);
    await titleInput(page).fill('我的标题');
    await saveSeo(page, { ogImage: '/uploads/portal/other.png' });

    // 数据过期后切回页面，触发重新读取
    const reloaded = page.waitForResponse((res) =>
      res.url().includes('page.getFrontendConfig'),
    );
    await page.clock.fastForward(60_000);
    await page.evaluate(() =>
      window.dispatchEvent(new Event('visibilitychange')),
    );
    await reloaded;
    await page.clock.runFor(1_000);
    await expect(merged).toHaveCount(0);

    finishUpload();
    await expect(merged).toBeVisible();
    await expect(item.getByAltText('preview')).toHaveAttribute(
      'src',
      '/uploads/portal/e2e.png',
    );
    await expect(titleInput(page)).toHaveValue('我的标题');
  });

  test('再次合并后仍提示之前冲突的区块', async ({ page }) => {
    const conflict = page.getByText(/请核对：.*SEO 配置/);
    await page.goto('/admin/setting');
    await titleInput(page).fill('我的标题');
    await saveSeo(page, { defaultTitle: { 'zh-CN': '对方的标题' } });
    await save(page);
    await expect(conflict).toBeVisible();

    await saveSeo(page, { ogImage: '/uploads/portal/other.png' });
    await save(page);
    // 对方的第二次修改合并进来后再检查提示
    await expect(
      page.locator('#setting-seo').getByAltText('preview'),
    ).toHaveAttribute('src', '/uploads/portal/other.png');
    await expect(conflict).toBeVisible();
  });

  test('保存前发出的读取晚于保存返回时，仍显示保存后的内容', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('/admin/setting');
    await titleInput(page).fill('保存后的标题');

    let release = () => {};
    const saved = new Promise<void>((resolve) => {
      release = resolve;
    });
    let delivered = () => {};
    const late = new Promise<void>((resolve) => {
      delivered = resolve;
    });
    await page.route('**/api/trpc/**getFrontendConfig**', async (route) => {
      const response = await route.fetch();
      await saved;
      await route.fulfill({ response }).catch(() => {});
      delivered();
    });

    // 数据过期后切回页面，触发重新读取
    const refetching = page.waitForRequest((req) =>
      req.url().includes('page.getFrontendConfig'),
    );
    await page.clock.fastForward(60_000);
    await page.evaluate(() =>
      window.dispatchEvent(new Event('visibilitychange')),
    );
    await refetching;

    await save(page);
    await expect(page.getByText('配置已保存')).toBeVisible();
    release();
    await late;
    await page.clock.runFor(1_000);
    await expect(titleInput(page)).toHaveValue('保存后的标题');
    await expect(page.getByText('有未保存的修改')).toHaveCount(0);
  });
});
