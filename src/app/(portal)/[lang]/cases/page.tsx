import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Pagination } from '@/components/Pagination';
import { type Lang, localizeHref } from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import { pageAlternates } from '@/i18n/metadata';
import { type LangParams, resolveLang } from '@/i18n/params';
import { parsePageParam } from '@/lib/portal-params';
import { formatSiteDate } from '@/lib/site-date';
import { isValidSlug } from '@/lib/slug';
import { getPortalConfig } from '@/server/services/config';
import { getPostsPage } from '@/server/services/portal-posts';
import inner from '../_components/inner-page.module.scss';
import { PageHero } from '../_components/PageHero';
import { Showcase } from './_components/Showcase';
import styles from './page.module.scss';

const PAGE_SIZE = 12;

type CasesSearchParams = Promise<{ page?: string | string[] }>;

interface CasesPageProps {
  params: LangParams;
  searchParams: CasesSearchParams;
}

export async function generateMetadata({
  params,
  searchParams,
}: CasesPageProps): Promise<Metadata> {
  const lang = await resolveLang(params);
  const page = parsePageParam((await searchParams).page) ?? 1;
  const cfg = await getPortalConfig(lang);
  return {
    title: cfg.cases.kicker || undefined,
    description: cfg.cases.subtitle || undefined,
    alternates: pageAlternates(
      page > 1 ? `/cases?page=${page}` : '/cases',
      lang,
    ),
  };
}

export default function CasesPage(props: CasesPageProps) {
  return (
    <Suspense>
      <Cases {...props} />
    </Suspense>
  );
}

async function Cases({ params, searchParams }: CasesPageProps) {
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
      <Suspense fallback={<div className={styles.loading} />}>
        <CaseList
          category={cases.category}
          lang={lang}
          searchParams={searchParams}
        />
      </Suspense>
    </div>
  );
}

async function CaseList({
  category,
  lang,
  searchParams,
}: {
  category: string;
  lang: Lang;
  searchParams: CasesSearchParams;
}) {
  const messages = getMessages(lang);
  const page = parsePageParam((await searchParams).page);
  if (page === null) notFound();
  // 分类别名来自后台配置，格式不对时按「没有案例」处理
  const { items, total } = isValidSlug(category)
    ? await getPostsPage(page, PAGE_SIZE, category, lang)
    : { items: [], total: 0 };
  const totalPages = Math.ceil(total / PAGE_SIZE);
  if (page > 1 && page > totalPages) notFound();

  if (items.length === 0) {
    return <p className={styles.empty}>{messages.pages.casesEmpty}</p>;
  }

  return (
    <>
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
            date: formatSiteDate(item.publishedAt),
            cover: item.coverImage,
          };
        })}
        key={page}
        offset={(page - 1) * PAGE_SIZE}
        total={total}
        viewLabel={messages.pages.viewCase}
      />
      <Pagination
        basePath={localizeHref('/cases', lang)}
        className={styles.pagination}
        currentPage={page}
        labels={messages.pagination}
        totalPages={totalPages}
      />
    </>
  );
}
