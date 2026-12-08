import type { Metadata } from 'next';
import { Suspense } from 'react';
import { type Lang, localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';
import { type LangParams, resolveLang } from '@/i18n/params';
import dayjs from '@/lib/dayjs';
import { isValidSlug } from '@/lib/slug';
import { getPortalConfig } from '@/server/services/config';
import { getPostsPage } from '@/server/services/portal-posts';
import inner from '../_components/inner-page.module.scss';
import { PageHero } from '../_components/PageHero';
import { Showcase } from './_components/Showcase';
import styles from './page.module.scss';

/** 案例页一次展示的上限 */
const MAX_CASES = 12;

export async function generateMetadata({
  params,
}: {
  params: LangParams;
}): Promise<Metadata> {
  const lang = await resolveLang(params);
  const cfg = await getPortalConfig(lang);
  return {
    title: cfg.cases.kicker || undefined,
    description: cfg.cases.subtitle || undefined,
    alternates: pageAlternates('/cases', lang),
  };
}

export default function CasesPage({ params }: { params: LangParams }) {
  return (
    <Suspense>
      <Cases params={params} />
    </Suspense>
  );
}

async function Cases({ params }: { params: LangParams }) {
  const lang = await resolveLang(params);
  const { cases } = await getPortalConfig(lang);

  return (
    <div className={inner.page}>
      <PageHero
        index="03"
        kicker={cases.kicker}
        subtitle={cases.subtitle}
        title={cases.title}
      />
      <Suspense>
        <CaseList category={cases.category} lang={lang} />
      </Suspense>
    </div>
  );
}

async function CaseList({ category, lang }: { category: string; lang: Lang }) {
  const t = getMessages(lang).pages;
  // 分类别名来自后台配置，格式不对时按「没有案例」处理
  const { items } = isValidSlug(category)
    ? await getPostsPage(1, MAX_CASES, category, lang)
    : { items: [] };

  if (items.length === 0) {
    return <p className={styles.empty}>{t.casesEmpty}</p>;
  }

  return (
    <Showcase
      items={items.map((item) => {
        // 摘要约定写成「品类 · 路线 · 说明」：前两段做标签，其余是说明
        const parts = item.excerpt.split(' · ');
        const tagged = parts.length >= 3;
        return {
          id: item.id,
          href: localizeHref(`/posts/${item.slug}`, lang),
          title: item.title,
          tags: tagged ? parts.slice(0, 2) : [],
          text: tagged ? parts.slice(2).join(' · ') : item.excerpt,
          date: dayjs(item.publishedAt).format('YYYY-MM-DD'),
          cover: item.coverImage,
        };
      })}
      viewLabel={t.viewCase}
    />
  );
}
