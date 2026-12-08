import type { Metadata } from 'next';
import { Suspense } from 'react';
import { type Lang, type LocaleKey, localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';
import { type LangParams, resolveLang } from '@/i18n/params';
import { pickI18nText } from '@/lib/i18n-text';
import { getFrontendConfig, getPortalConfig } from '@/server/services/config';
import {
  getCasesCategoryId,
  getLatestPosts,
} from '@/server/services/portal-posts';
import inner from './_components/inner-page.module.scss';
import { HomeCta } from './_home/Cta';
import { HomeFeatures } from './_home/Features';
import { HomeHero } from './_home/Hero';
import { HomeScene } from './_home/HomeScene';
import { HomeLatestPosts } from './_home/LatestPosts';
import { HomeStats } from './_home/Stats';
import { HomeStory } from './_home/Story';

export async function generateMetadata({
  params,
}: {
  params: LangParams;
}): Promise<Metadata> {
  const lang = await resolveLang(params);
  // 首页直接用站点标题，不套「页面 | 站点」模板
  return { alternates: pageAlternates('/', lang) };
}

const BRAND_LOCALE: LocaleKey = 'en-US';

/** 把配置里的站内链接换成当前语言的地址 */
function withLocalHrefs<T extends object>(block: T, lang: Lang): T {
  const next = { ...block } as Record<string, unknown>;
  for (const [key, value] of Object.entries(block)) {
    if (typeof value === 'string' && /href$/i.test(key)) {
      next[key] = localizeHref(value, lang);
    }
  }
  return next as T;
}

export default function HomePage({ params }: { params: LangParams }) {
  return (
    <Suspense>
      <Home params={params} />
    </Suspense>
  );
}

async function Home({ params }: { params: LangParams }) {
  const lang = await resolveLang(params);
  const [cfg, rawCfg] = await Promise.all([
    getPortalConfig(lang),
    getFrontendConfig(),
  ]);
  const home = cfg.home;
  const postsCfg = home?.latestPosts;
  const messages = getMessages(lang);
  // 印在集装箱侧面的品牌字样：箱体贴图只画西文，固定取英文站名
  const brand = pickI18nText(
    rawCfg.basic?.systemTitle,
    BRAND_LOCALE,
    'XINGYUNQI',
  );
  const story = home?.story;

  const latestPosts = postsCfg?.enabled
    ? await getLatestPosts(postsCfg.count || 3, await getCasesCategoryId())
    : [];

  return (
    <div className={inner.scenePage}>
      <HomeScene brand={brand} />
      {home?.hero?.enabled && <HomeHero {...withLocalHrefs(home.hero, lang)} />}
      {story?.enabled && (
        <HomeStory
          box={story.box}
          open={withLocalHrefs(story.open, lang)}
          process={withLocalHrefs(story.process, lang)}
          stack={withLocalHrefs(story.stack, lang)}
          steps={cfg.process?.steps}
        />
      )}
      <div className={inner.solid}>
        {home?.features?.enabled && (
          <HomeFeatures {...home.features} items={cfg.business?.items} />
        )}
        {home?.stats?.enabled && <HomeStats items={home.stats.items ?? []} />}
        {postsCfg?.enabled && latestPosts.length > 0 && (
          <HomeLatestPosts
            lang={lang}
            moreText={messages.home.viewAll}
            posts={latestPosts}
            title={postsCfg.title}
          />
        )}
        {home?.cta?.enabled && <HomeCta {...withLocalHrefs(home.cta, lang)} />}
      </div>
    </div>
  );
}
