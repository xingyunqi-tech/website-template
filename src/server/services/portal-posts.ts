import 'server-only';
import { TRPCError } from '@trpc/server';
import { cacheLife } from 'next/cache';
import { api } from '@/lib/trpc/server';

export async function getLatestPosts(limit?: number) {
  'use cache';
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

export async function getPostsPage(
  page: number,
  pageSize: number,
  category?: string,
) {
  'use cache';
  cacheLife('minutes');
  return api.posts.paged({ page, pageSize, category });
}

export async function getPostCategories() {
  'use cache';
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

export async function getAdjacentPosts(id: number) {
  'use cache';
  cacheLife('minutes');
  return api.posts.adjacent({ id });
}
