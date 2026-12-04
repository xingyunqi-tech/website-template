import { revalidateTag } from 'next/cache';

// 门户内容的跨请求缓存 tag：读取侧 cacheTag，后台写入成功后 expireCacheTags
export const POSTS_TAG = 'posts';
export const PAGES_TAG = 'pages';
export const POST_CATEGORIES_TAG = 'post-categories';

export function expireCacheTags(...tags: string[]): void {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
}
