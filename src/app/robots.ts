import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { env } from '@/env';

const BASE_URL = env.BETTER_AUTH_URL ?? 'http://localhost:3000';

// BETTER_AUTH_URL 是运行时变量，按请求读取
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/'],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
