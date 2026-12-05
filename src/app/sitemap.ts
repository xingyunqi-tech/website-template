import type { MetadataRoute } from 'next';
import { cacheLife, cacheTag } from 'next/cache';
import { env } from '@/env';
import { PAGES_TAG, POSTS_TAG } from '@/server/services/cache-tags';
import { getPublishedPageSlugs } from '@/server/services/portal-pages';
import { getPublishedPostSlugs } from '@/server/services/portal-posts';

const BASE_URL = env.BETTER_AUTH_URL ?? 'http://localhost:3000';

const STATIC_PATHS = [
  { path: '', priority: 1.0 },
  { path: '/posts', priority: 0.8 },
  { path: '/contact', priority: 0.5 },
];

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap();
}

async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheTag(POSTS_TAG, PAGES_TAG);
  cacheLife('minutes');
  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map(
    ({ path, priority }) => ({
      url: `${BASE_URL}${path}`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority,
    }),
  );

  const [postItems, pageItems] = await Promise.all([
    getPublishedPostSlugs(),
    getPublishedPageSlugs(),
  ]);

  const pageEntries: MetadataRoute.Sitemap = pageItems.map((p) => ({
    url: `${BASE_URL}/${p.slug}`,
    lastModified: p.updatedAt ?? new Date(),
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  const postEntries: MetadataRoute.Sitemap = postItems.map((p) => ({
    url: `${BASE_URL}/posts/${p.slug}`,
    lastModified: p.updatedAt ?? new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  return [...staticEntries, ...pageEntries, ...postEntries];
}
