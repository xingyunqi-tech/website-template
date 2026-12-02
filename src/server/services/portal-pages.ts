import 'server-only';
import { TRPCError } from '@trpc/server';
import { cacheLife } from 'next/cache';
import { api } from '@/lib/trpc/server';

export async function getPublishedPage(slug: string) {
  'use cache';
  cacheLife('minutes');
  try {
    return await api.pages.getBySlug({ slug });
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

export async function getPublishedPageSlugs() {
  'use cache';
  try {
    const rows = await api.pages.listPublished();
    cacheLife('minutes');
    return rows;
  } catch (err) {
    console.warn('[pages] 单页列表读取失败，已降级为空列表:', err);
    cacheLife('fallback');
    return [];
  }
}
