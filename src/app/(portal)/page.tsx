import type { Metadata } from 'next';
import { getFrontendConfig } from '@/server/services/config';
import { getLatestPosts } from '@/server/services/portal-posts';
import { HomeCta } from './_home/Cta';
import { HomeFeatures } from './_home/Features';
import { HomeHero } from './_home/Hero';
import { HomeScene } from './_home/HomeScene';
import styles from './_home/home.module.scss';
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
    ? await getLatestPosts(postsCfg.count || 3)
    : [];

  return (
    <div className={styles.home}>
      <HomeScene />
      {home?.hero?.enabled && <HomeHero {...home.hero} />}
      {home?.features?.enabled && <HomeFeatures {...home.features} />}
      {home?.stats?.enabled && <HomeStats items={home.stats.items ?? []} />}
      {postsCfg?.enabled && latestPosts.length > 0 && (
        <HomeLatestPosts posts={latestPosts} title={postsCfg.title} />
      )}
      {home?.cta?.enabled && <HomeCta {...home.cta} />}
    </div>
  );
}
