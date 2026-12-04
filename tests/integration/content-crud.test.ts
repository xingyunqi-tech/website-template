import { eq, inArray } from 'drizzle-orm';
import { revalidateTag } from 'next/cache';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { db } from '@/server/db';
import { leads, pages, postCategories, posts } from '@/server/db/schema';
import {
  PAGES_TAG,
  POST_CATEGORIES_TAG,
  POSTS_TAG,
} from '@/server/services/cache-tags';
import { ADMIN, callerFor, ensureAdminUser, hasDb } from './helpers';

const RUN = `t${Date.now()}`;

describe.skipIf(!hasDb)('内容管理 CRUD', () => {
  const admin = callerFor(ADMIN);
  const anon = callerFor(null);
  const postIds: number[] = [];
  const categoryIds: number[] = [];
  const pageIds: number[] = [];

  beforeAll(ensureAdminUser);
  afterAll(async () => {
    if (postIds.length)
      await db.delete(posts).where(inArray(posts.id, postIds));
    if (categoryIds.length)
      await db
        .delete(postCategories)
        .where(inArray(postCategories.id, categoryIds));
    if (pageIds.length)
      await db.delete(pages).where(inArray(pages.id, pageIds));
  });

  async function createPost(isPublished: boolean, categoryId?: number) {
    const slug = `${RUN}-post-${postIds.length}`;
    const row = await admin.posts.adminCreate({
      title: `${RUN} post ${postIds.length}`,
      slug,
      categoryId,
      publishedAt: new Date('2026-04-15T02:00:00Z'),
      isPublished,
    });
    if (!row) throw new Error('adminCreate returned nothing');
    postIds.push(row.id);
    return { id: row.id, slug };
  }

  it('可选字段为空的文章，按读取结果原样回传即可保存', async () => {
    const { id } = await createPost(false);
    const row = await admin.posts.adminGet({ id });
    expect(row.content).toBeNull();

    await expect(
      admin.posts.adminUpdate({
        id,
        title: `${row.title} edited`,
        publishedAt: row.publishedAt,
        content: row.content,
        coverImage: row.coverImage,
        isPublished: row.isPublished,
      }),
    ).resolves.toEqual({ success: true });
    expect((await admin.posts.adminGet({ id })).title).toBe(
      `${row.title} edited`,
    );
  });

  it('公开接口只返回已发布的文章', async () => {
    const draft = await createPost(false);
    const live = await createPost(true);
    const ids = (await anon.posts.list({})).map((n) => n.id);
    expect(ids).toContain(live.id);
    expect(ids).not.toContain(draft.id);
    await expect(
      anon.posts.getBySlug({ slug: draft.slug }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('切换发布状态后公开接口可见性随之变化', async () => {
    const { id, slug } = await createPost(false);
    await admin.posts.adminTogglePublish({ id, isPublished: true });
    await expect(anon.posts.getBySlug({ slug })).resolves.toMatchObject({
      id,
    });
    await admin.posts.adminTogglePublish({ id, isPublished: false });
    await expect(anon.posts.getBySlug({ slug })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('未填写 URL 别名时根据标题生成，重复别名返回 CONFLICT', async () => {
    const row = await admin.posts.adminCreate({
      title: `${RUN} Auto Slug`,
      publishedAt: new Date(),
    });
    if (!row) throw new Error('adminCreate returned nothing');
    postIds.push(row.id);
    const created = await admin.posts.adminGet({ id: row.id });
    expect(created.slug).toBe(`${RUN} auto slug`.replace(/ /g, '-'));

    const dup = await admin.posts
      .adminCreate({
        title: 'dup',
        slug: created.slug,
        publishedAt: new Date(),
      })
      .catch((e: unknown) => e);
    expect(dup).toMatchObject({ code: 'CONFLICT' });
  });

  it('按分类筛选只返回该分类下已发布的文章', async () => {
    const category = await admin.postCategories.adminCreate({
      name: `${RUN} category`,
      slug: `${RUN}-category`,
      sortOrder: 0,
    });
    if (!category) throw new Error('category create returned nothing');
    categoryIds.push(category.id);
    const inCategory = await createPost(true, category.id);
    const other = await createPost(true);

    const { items } = await anon.posts.paged({
      category: `${RUN}-category`,
      pageSize: 50,
    });
    const ids = items.map((p) => p.id);
    expect(ids).toContain(inCategory.id);
    expect(ids).not.toContain(other.id);
  });

  it('文章、分类、单页写入成功后使对应的门户缓存 tag 失效', async () => {
    const revalidate = vi.mocked(revalidateTag);
    const expiredTags = () => revalidate.mock.calls.map(([tag]) => tag);

    revalidate.mockClear();
    const { id } = await createPost(false);
    await admin.posts.adminTogglePublish({ id, isPublished: true });
    expect(expiredTags()).toEqual([POSTS_TAG, POSTS_TAG]);

    revalidate.mockClear();
    const category = await admin.postCategories.adminCreate({
      name: `${RUN} tag category`,
      slug: `${RUN}-tag-category`,
      sortOrder: 0,
    });
    if (!category) throw new Error('category create returned nothing');
    categoryIds.push(category.id);
    expect(expiredTags()).toEqual([POST_CATEGORIES_TAG]);

    revalidate.mockClear();
    const page = await admin.pages.adminCreate({
      title: 'Tag',
      slug: `${RUN}-tag-page`,
    });
    if (!page) throw new Error('page create returned nothing');
    pageIds.push(page.id);
    expect(expiredTags()).toEqual([PAGES_TAG]);
    expect(revalidate).toHaveBeenCalledWith(PAGES_TAG, { expire: 0 });
  });

  it('单页仅发布后可访问，系统保留别名被拒绝', async () => {
    const slug = `${RUN}-about`;
    const row = await admin.pages.adminCreate({ title: 'About', slug });
    if (!row) throw new Error('page create returned nothing');
    pageIds.push(row.id);
    await expect(anon.pages.getBySlug({ slug })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await admin.pages.adminTogglePublish({ id: row.id, isPublished: true });
    await expect(anon.pages.getBySlug({ slug })).resolves.toMatchObject({
      title: 'About',
    });

    await expect(
      admin.pages.adminCreate({ title: 'x', slug: 'posts' }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('联系表单蜜罐字段被填写时不入库', async () => {
    const email = `${RUN}-bot@test.local`;
    await expect(
      anon.leads.submitContact({
        firstName: 'Bot',
        lastName: 'Bot',
        email,
        message: 'spam',
        website: 'https://spam.example',
      }),
    ).resolves.toEqual({ success: true });
    expect(await db.$count(leads, eq(leads.email, email))).toBe(0);
  });
});
