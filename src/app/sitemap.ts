import type { MetadataRoute } from 'next';
import { cacheLife, cacheTag } from 'next/cache';
import { connection } from 'next/server';
import { env } from '@/env';
import { alternateHrefs, HTML_LANG, LANGS, type Lang } from '@/i18n/config';
import { PAGES_TAG, POSTS_TAG } from '@/server/services/cache-tags';
import { getPublishedPageSlugs } from '@/server/services/portal-pages';
import { getPublishedPostSlugs } from '@/server/services/portal-posts';

const BASE_URL = env.BETTER_AUTH_URL ?? 'http://localhost:3000';

/** 一个页面在每种语言下各出一条，并互相标注对应版本 */
function localized(
  path: string,
  rest: Omit<MetadataRoute.Sitemap[number], 'url' | 'alternates'>,
): MetadataRoute.Sitemap {
  const hrefs = alternateHrefs(path || '/');
  const absolute = (lang: Lang) =>
    `${BASE_URL}${hrefs[lang] === '/' ? '' : hrefs[lang]}`;
  const languages = Object.fromEntries(
    LANGS.map((lang) => [HTML_LANG[lang], absolute(lang)]),
  );
  return LANGS.map((lang) => ({
    ...rest,
    url: absolute(lang),
    alternates: { languages },
  }));
}

const STATIC_PATHS = [
  { path: '', priority: 1.0 },
  { path: '/process', priority: 0.8 },
  { path: '/business', priority: 0.8 },
  { path: '/cases', priority: 0.8 },
  { path: '/posts', priority: 0.8 },
  { path: '/contact', priority: 0.5 },
];

// BETTER_AUTH_URL 是运行时变量，按请求读取
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  return buildSitemap();
}

async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheTag(POSTS_TAG, PAGES_TAG);
  cacheLife('minutes');
  const staticEntries = STATIC_PATHS.flatMap(({ path, priority }) =>
    localized(path, {
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority,
    }),
  );

  const [postItems, pageItems] = await Promise.all([
    getPublishedPostSlugs(),
    getPublishedPageSlugs(),
  ]);

  const pageEntries = pageItems.flatMap((p) =>
    localized(`/${p.slug}`, {
      lastModified: p.updatedAt ?? new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    }),
  );

  const postEntries = postItems.flatMap((p) =>
    localized(`/posts/${p.slug}`, {
      lastModified: p.updatedAt ?? new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    }),
  );

  return [...staticEntries, ...pageEntries, ...postEntries];
}
