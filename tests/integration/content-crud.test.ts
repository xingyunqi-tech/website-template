import { inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { posts } from '@/server/db/schema';
import { ADMIN, callerFor, ensureAdminUser, hasDb } from './helpers';

const RUN = `t${Date.now()}`;

describe.skipIf(!hasDb)('内容管理 CRUD', () => {
  const admin = callerFor(ADMIN);
  const anon = callerFor(null);
  const postIds: number[] = [];

  beforeAll(ensureAdminUser);
  afterAll(async () => {
    if (postIds.length)
      await db.delete(posts).where(inArray(posts.id, postIds));
  });

  async function createPost(isPublished: boolean) {
    const row = await admin.posts.adminCreate({
      title: `${RUN} post ${postIds.length}`,
      publishedAt: new Date('2026-04-15T02:00:00Z'),
      isPublished,
    });
    if (!row) throw new Error('adminCreate returned nothing');
    postIds.push(row.id);
    return row.id;
  }

  it('可选字段为空的文章，按读取结果原样回传即可保存', async () => {
    const id = await createPost(false);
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
    expect(ids).toContain(live);
    expect(ids).not.toContain(draft);
    await expect(anon.posts.getById({ id: draft })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('切换发布状态后公开接口可见性随之变化', async () => {
    const id = await createPost(false);
    await admin.posts.adminTogglePublish({ id, isPublished: true });
    await expect(anon.posts.getById({ id })).resolves.toMatchObject({ id });
    await admin.posts.adminTogglePublish({ id, isPublished: false });
    await expect(anon.posts.getById({ id })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
