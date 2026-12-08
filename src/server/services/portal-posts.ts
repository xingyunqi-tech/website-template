import 'server-only';
import { TRPCError } from '@trpc/server';
import { cacheLife, cacheTag } from 'next/cache';
import { DEFAULT_LANG, type Lang } from '@/i18n/config';
import { api } from '@/lib/trpc/server';
import { POST_CATEGORIES_TAG, POSTS_TAG } from '@/server/services/cache-tags';
import { getPortalConfig } from '@/server/services/config';

export async function getLatestPosts(
  limit?: number,
  excludeCategoryId?: number,
) {
  'use cache';
  cacheTag(POSTS_TAG);
  try {
    const rows = await api.posts.list({ limit, excludeCategoryId });
    cacheLife('minutes');
    return rows;
  } catch (err) {
    console.warn('[posts] 已发布文章读取失败，已降级为空列表:', err);
    cacheLife('fallback');
    return [];
  }
}

export async function getPublishedPostSlugs() {
  'use cache';
  cacheTag(POSTS_TAG);
  try {
    const rows = await api.posts.listPublished();
    cacheLife('minutes');
    return rows;
  } catch (err) {
    console.warn('[posts] 文章列表读取失败，已降级为空列表:', err);
    cacheLife('fallback');
    return [];
  }
}

export async function getPostsPage(
  page: number,
  pageSize: number,
  category?: string,
  lang: Lang = DEFAULT_LANG,
  excludeCategoryId?: number,
) {
  'use cache';
  cacheTag(POSTS_TAG, POST_CATEGORIES_TAG);
  cacheLife('minutes');
  return api.posts.paged({
    page,
    pageSize,
    category,
    excludeCategoryId,
    lang,
  });
}

/**
 * 案例页用的列表。案例页是静态预渲染的：读取失败（例如构建时没有数据库）时
 * 降级为空列表并很快重试，而不是让整个页面的预渲染失败。
 */
export async function getCasePosts(
  category: string,
  limit: number,
  lang: Lang = DEFAULT_LANG,
) {
  'use cache';
  cacheTag(POSTS_TAG, POST_CATEGORIES_TAG);
  try {
    const { items } = await api.posts.paged({
      page: 1,
      pageSize: limit,
      category,
      lang,
    });
    cacheLife('minutes');
    return items;
  } catch (err) {
    console.warn('[posts] 案例读取失败，已降级为空列表:', err);
    cacheLife('fallback');
    return [];
  }
}

export async function getPostCategories() {
  'use cache';
  cacheTag(POST_CATEGORIES_TAG);
  try {
    const rows = await api.postCategories.list();
    cacheLife('minutes');
    return rows;
  } catch (err) {
    console.warn('[posts] 文章分类读取失败，已降级为空列表:', err);
    cacheLife('fallback');
    return [];
  }
}

export async function getPublishedPost(slug: string) {
  'use cache';
  cacheTag(POSTS_TAG);
  cacheLife('minutes');
  try {
    return await api.posts.getBySlug({ slug });
  } catch (err) {
    if (
      err instanceof TRPCError &&
      (err.code === 'NOT_FOUND' || err.code === 'BAD_REQUEST')
    ) {
      return null;
    }
    throw err;
  }
}

export async function getAdjacentPosts(
  id: number,
  lang: Lang = DEFAULT_LANG,
  separateCategoryId?: number,
) {
  'use cache';
  cacheTag(POSTS_TAG);
  cacheLife('minutes');
  return api.posts.adjacent({ id, lang, separateCategoryId });
}

/**
 * 「案例」分类的 id。案例在 /cases 单独成页，不进新闻动态的列表、
 * 首页最新文章和上一篇/下一篇。未配置或分类不存在时返回 undefined。
 */
export async function getCasesCategoryId(): Promise<number | undefined> {
  const { cases } = await getPortalConfig(DEFAULT_LANG);
  if (!cases.category) return undefined;
  const categories = await getPostCategories();
  return categories.find((c) => c.slug === cases.category)?.id;
}
