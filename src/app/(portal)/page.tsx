import type { Metadata } from 'next';
import { api } from '@/lib/trpc/server';
import { getFrontendConfig } from '@/server/services/config';
import { HomeCta } from './_home/Cta';
import { HomeFeatures } from './_home/Features';
import { HomeHero } from './_home/Hero';
import { HomeLatestPosts } from './_home/LatestPosts';
import { HomeStats } from './_home/Stats';

export const metadata: Metadata = {
  title: 'Home',
};

export default async function HomePage() {
  const cfg = await getFrontendConfig();
  const home = cfg.home;
  const postsCfg = home?.latestPosts;

  const latestPosts = postsCfg?.enabled
    ? await api.posts.list({ limit: postsCfg.count || 3 }).catch((err) => {
        console.warn('[home] 最新文章读取失败:', err);
        return [];
      })
    : [];

  return (
    <>
      {home?.hero?.enabled && <HomeHero {...home.hero} />}
      {home?.features?.enabled && <HomeFeatures {...home.features} />}
      {home?.stats?.enabled && <HomeStats items={home.stats.items ?? []} />}
      {postsCfg?.enabled && latestPosts.length > 0 && (
        <HomeLatestPosts posts={latestPosts} title={postsCfg.title} />
      )}
      {home?.cta?.enabled && <HomeCta {...home.cta} />}
    </>
  );
}
