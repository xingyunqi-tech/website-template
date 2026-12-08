import type { Metadata } from 'next';
import { pickI18nText } from '@/lib/i18n-text';
import { getFrontendConfig } from '@/server/services/config';
import { getLatestPosts } from '@/server/services/portal-posts';
import { HomeCta } from './_home/Cta';
import { HomeFeatures } from './_home/Features';
import { HomeHero } from './_home/Hero';
import { HomeScene } from './_home/HomeScene';
import styles from './_home/home.module.scss';
import { HomeLatestPosts } from './_home/LatestPosts';
import { HomeStats } from './_home/Stats';
import { HomeStory } from './_home/Story';

export const metadata: Metadata = {
  title: 'Home',
};

export default async function HomePage() {
  const cfg = await getFrontendConfig();
  const home = cfg.home;
  const postsCfg = home?.latestPosts;
  // 印在集装箱侧面的品牌字样：取英文站名
  const brand = pickI18nText(cfg.basic?.systemTitle, 'en-US', 'XINGYUNQI');

  const latestPosts = postsCfg?.enabled
    ? await getLatestPosts(postsCfg.count || 3)
    : [];

  return (
    <div className={styles.home}>
      <HomeScene brand={brand} />
      {home?.hero?.enabled && <HomeHero {...home.hero} />}
      {home?.story?.enabled && <HomeStory {...home.story} />}
      <div className={styles.solid}>
        {home?.features?.enabled && <HomeFeatures {...home.features} />}
        {home?.stats?.enabled && <HomeStats items={home.stats.items ?? []} />}
        {postsCfg?.enabled && latestPosts.length > 0 && (
          <HomeLatestPosts posts={latestPosts} title={postsCfg.title} />
        )}
        {home?.cta?.enabled && <HomeCta {...home.cta} />}
      </div>
    </div>
  );
}
