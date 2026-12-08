import type { Metadata } from 'next';
import Link from 'next/link';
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
import styles from './page.module.scss';

/** 案例页一次展示的上限；超出部分请到文章列表按分类查看 */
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
      <section className={inner.section}>
        <Suspense>
          <CaseList category={cases.category} lang={lang} />
        </Suspense>
      </section>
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
    <ul className={styles.gallery}>
      {items.map((item) => (
        <li className={styles.cell} key={item.id}>
          <Link
            className={styles.card}
            href={localizeHref(`/posts/${item.slug}`, lang)}
          >
            <div className={styles.cover}>
              {item.coverImage ? (
                <img alt={item.title} src={item.coverImage} />
              ) : (
                <span aria-hidden className={inner.mono}>
                  {t.imagePlaceholder}
                </span>
              )}
            </div>
            <time
              className={`${inner.mono} ${styles.date}`}
              dateTime={dayjs(item.publishedAt).toISOString()}
            >
              {dayjs(item.publishedAt).format('YYYY-MM-DD')}
            </time>
            <h2 className={styles.title}>{item.title}</h2>
            {item.excerpt && <p className={styles.excerpt}>{item.excerpt}</p>}
            <span className={`${inner.mono} ${styles.more}`}>
              {t.viewCase} <span aria-hidden>→</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
