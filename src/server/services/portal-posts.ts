import 'server-only';
import { TRPCError } from '@trpc/server';
import { cacheLife, cacheTag } from 'next/cache';
import { DEFAULT_LANG, type Lang } from '@/i18n/config';
import { api } from '@/lib/trpc/server';
import { POST_CATEGORIES_TAG, POSTS_TAG } from '@/server/services/cache-tags';

export async function getLatestPosts(limit?: number) {
  'use cache';
  cacheTag(POSTS_TAG);
  try {
    const rows = await api.posts.list({ limit });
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
) {
  'use cache';
  cacheTag(POSTS_TAG, POST_CATEGORIES_TAG);
  cacheLife('minutes');
  return api.posts.paged({ page, pageSize, category, lang });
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

export async function getAdjacentPosts(id: number, lang: Lang = DEFAULT_LANG) {
  'use cache';
  cacheTag(POSTS_TAG);
  cacheLife('minutes');
  return api.posts.adjacent({ id, lang });
}
