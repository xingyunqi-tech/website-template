import type { MetadataRoute } from 'next';
import { env } from '@/env';
import { api } from '@/lib/trpc/server';

const BASE_URL = env.BETTER_AUTH_URL ?? 'http://localhost:3000';

// 构建期无数据库时生成的是降级结果，需定期重新生成
export const revalidate = 300;

const STATIC_PATHS = [
  { path: '', priority: 1.0 },
  { path: '/posts', priority: 0.8 },
  { path: '/contact', priority: 0.5 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map(
    ({ path, priority }) => ({
      url: `${BASE_URL}${path}`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority,
    }),
  );

  // 数据库不可用时降级为空列表，避免 CI/构建阶段崩溃；
  // 仍记 warn 日志，避免生产返回不完整 sitemap 长期被忽略。
  const postItems = await api.posts.list({}).catch((err) => {
    console.warn('[sitemap] posts 查询失败，已降级为空', err);
    return [];
  });

  const postEntries: MetadataRoute.Sitemap = postItems.map((p) => ({
    url: `${BASE_URL}/posts/${p.id}`,
    lastModified: p.updatedAt ?? new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  return [...staticEntries, ...postEntries];
}
